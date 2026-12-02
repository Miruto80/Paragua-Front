import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faTrash,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import api from "../../services/api.js";
import "../../assets/css/ReservationModal.css";
import "../../assets/css/ReservationRooms.css";

const MAX_ROOMS = 10;

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateValue, days) {
  const date = new Date(`${dateValue}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function getDefaultDates() {
  const checkIn = addDays(toDateInputValue(new Date()), 1);
  return { checkIn, checkOut: addDays(checkIn, 1) };
}

function getNightCount(checkIn, checkOut) {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  return Math.max(0, (end - start) / 86400000);
}

function formatMoney(value) {
  return `€${Number(value || 0).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getApiErrorMessage(error) {
  const messages = error?.response?.data?.errors
    ?.map(({ msg }) => msg)
    .filter(Boolean);
  return messages?.length
    ? messages.join(". ")
    : error?.response?.data?.message || "No se pudo verificar la disponibilidad.";
}

export default function ReservationModal({ open, room, capacity, onClose }) {
  const dialogRef = useRef(null);
  const navigate = useNavigate();
  const [initialDates] = useState(getDefaultDates);
  const [checkIn, setCheckIn] = useState(initialDates.checkIn);
  const [checkOut, setCheckOut] = useState(initialDates.checkOut);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedRooms, setSelectedRooms] = useState([]);
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const minimumCheckOut = addDays(checkIn, 1);
  const nights = getNightCount(checkIn, checkOut);
  const totalGuests = selectedRooms.reduce(
    (total, selection) => total + selection.cantidad_personas,
    0,
  );
  const totalEuro = selectedRooms.reduce(
    (total, selection) =>
      total +
      Number(selection.room.precio_por_persona) *
        selection.cantidad_personas *
        nights,
    0,
  );

  const roomsByCapacity = useMemo(() => {
    const groups = new Map();
    [...availableRooms]
      .sort(
        (first, second) =>
          Number(first.capacidad) - Number(second.capacidad) ||
          String(first.numero).localeCompare(String(second.numero), "es", { numeric: true }),
      )
      .forEach((available) => {
        const key = Number(available.capacidad);
        groups.set(key, [...(groups.get(key) || []), available]);
      });
    return [...groups.entries()];
  }, [availableRooms]);

  const isSelected = (roomId) =>
    selectedRooms.some(({ room: selected }) => Number(selected.id) === Number(roomId));

  const resetAvailability = () => {
    setAvailabilityChecked(false);
    setAvailableRooms([]);
    setSelectedRooms([]);
    setNotice("");
    setErrorMessage("");
  };

  const handleClose = () => {
    resetAvailability();
    onClose();
  };

  const handleCheckInChange = (event) => {
    const nextCheckIn = event.target.value;
    setCheckIn(nextCheckIn);
    if (!nextCheckIn || nextCheckIn >= checkOut) {
      setCheckOut(addDays(nextCheckIn || initialDates.checkIn, 1));
    }
    resetAvailability();
  };

  const handleCheckOutChange = (event) => {
    setCheckOut(event.target.value);
    resetAvailability();
  };

  const handleAvailabilityCheck = async (event) => {
    event.preventDefault();
    setLoadingAvailability(true);
    resetAvailability();

    try {
      const { data } = await api.get("/habitaciones/disponibles", {
        params: { fecha_entrada: checkIn, fecha_salida: checkOut },
      });
      const rooms = Array.isArray(data) ? data : [];
      setAvailableRooms(rooms);
      setAvailabilityChecked(true);

      // La habitación desde la que se abrió el modal queda preseleccionada si está libre.
      if (room?.id) {
        const preselected = rooms.find(({ id }) => Number(id) === Number(room.id));
        if (preselected) {
          setSelectedRooms([{
            room: preselected,
            cantidad_personas: Math.min(
              Number(capacity) || 1,
              Number(preselected.capacidad),
            ),
          }]);
        } else {
          setNotice(
            `La habitación N.º ${room.numero} no está disponible para esas fechas. Puedes elegir cualquiera de las habitaciones libres.`,
          );
        }
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setLoadingAvailability(false);
    }
  };

  const toggleRoom = (roomToToggle) => {
    setErrorMessage("");
    if (isSelected(roomToToggle.id)) {
      setSelectedRooms((current) =>
        current.filter(({ room: selected }) => Number(selected.id) !== Number(roomToToggle.id)),
      );
      return;
    }
    if (selectedRooms.length >= MAX_ROOMS) return;
    setSelectedRooms((current) => [
      ...current,
      { room: roomToToggle, cantidad_personas: 1 },
    ]);
  };

  const changeGuestCount = (roomId, guestCount) => {
    setSelectedRooms((current) =>
      current.map((selection) =>
        Number(selection.room.id) === Number(roomId)
          ? { ...selection, cantidad_personas: Number(guestCount) }
          : selection,
      ),
    );
  };

  const continueToCheckout = () => {
    const reservation = {
      checkIn,
      checkOut,
      capacity,
      rooms: selectedRooms.map(({ room: selected, cantidad_personas }) => ({
        id: Number(selected.id),
        numero: selected.numero,
        capacidad: Number(selected.capacidad),
        precio_por_persona: Number(selected.precio_por_persona),
        cantidad_personas,
      })),
    };

    handleClose();
    navigate("/reserva/checkout", { state: reservation });
  };

  return (
    <dialog
      className="reservation-modal"
      ref={dialogRef}
      aria-labelledby="reservation-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="reservation-modal-header">
        <div>
          <span className="reservation-modal-eyebrow">Hotel La Paragua</span>
          <h2 id="reservation-modal-title">Reserva tus habitaciones</h2>
          <p>Elige tus fechas y selecciona las habitaciones que prefieras para tu grupo.</p>
        </div>
        <button
          className="reservation-modal-close"
          type="button"
          aria-label="Cerrar reserva"
          onClick={handleClose}
        >
          <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
        </button>
      </div>

      <form className="reservation-modal-form" onSubmit={handleAvailabilityCheck}>
        <div className="room-reservation-fields">
          <label>
            <span>
              <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />
              Entrada
            </span>
            <input
              type="date"
              value={checkIn}
              min={initialDates.checkIn}
              onChange={handleCheckInChange}
              required
            />
          </label>

          <label>
            <span>
              <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />
              Salida
            </span>
            <input
              type="date"
              value={checkOut}
              min={minimumCheckOut}
              onChange={handleCheckOutChange}
              required
            />
          </label>
        </div>

        <button
          className="reservation-modal-submit"
          type="submit"
          disabled={loadingAvailability}
        >
          {loadingAvailability ? "Verificando..." : "Ver habitaciones disponibles"}
        </button>

        {availabilityChecked && (
          <section className="reservation-availability-results" aria-live="polite">
            {notice && <p className="reservation-modal-error" role="alert">{notice}</p>}

            {availableRooms.length === 0 ? (
              <p className="reservation-modal-error" role="alert">
                No hay habitaciones disponibles para esas fechas. Prueba con otras fechas.
              </p>
            ) : (
              <>
                <h3>Habitaciones disponibles</h3>
                {roomsByCapacity.map(([roomCapacity, rooms]) => (
                  <fieldset className="reservation-room-group" key={roomCapacity}>
                    <legend>
                      Para {roomCapacity} personas · {rooms.length}{" "}
                      {rooms.length === 1 ? "libre" : "libres"}
                    </legend>
                    <div className="reservation-room-options">
                      {rooms.map((available) => {
                        const selected = isSelected(available.id);
                        return (
                          <button
                            key={available.id}
                            type="button"
                            className={`reservation-room-option${selected ? " is-selected" : ""}`}
                            aria-pressed={selected}
                            disabled={!selected && selectedRooms.length >= MAX_ROOMS}
                            onClick={() => toggleRoom(available)}
                          >
                            <strong>Hab. {available.numero}</strong>
                            <span>{formatMoney(available.precio_por_persona)}/persona</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
                {selectedRooms.length >= MAX_ROOMS && (
                  <small>Se permiten hasta {MAX_ROOMS} habitaciones por reserva.</small>
                )}

                {selectedRooms.length > 0 && (
                  <>
                    <h3>Tu selección</h3>
                    {selectedRooms.map(({ room: selected, cantidad_personas }) => (
                      <div className="reservation-selected-room" key={selected.id}>
                        <div>
                          <strong>Habitación {selected.numero}</strong>
                          <span>
                            {formatMoney(selected.precio_por_persona)} por persona/noche
                          </span>
                        </div>
                        <label>
                          <span className="visually-hidden">
                            Huéspedes para habitación {selected.numero}
                          </span>
                          <select
                            value={cantidad_personas}
                            onChange={(event) => changeGuestCount(selected.id, event.target.value)}
                          >
                            {Array.from({ length: Number(selected.capacidad) }, (_, index) => index + 1)
                              .map((count) => (
                                <option key={count} value={count}>
                                  {count} {count === 1 ? "persona" : "personas"}
                                </option>
                              ))}
                          </select>
                        </label>
                        <button
                          className="reservation-remove-room"
                          type="button"
                          aria-label={`Quitar habitación ${selected.numero}`}
                          onClick={() => toggleRoom(selected)}
                        >
                          <FontAwesomeIcon icon={faTrash} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </>
                )}

                <p className="reservation-modal-price">
                  {selectedRooms.length}{" "}
                  {selectedRooms.length === 1 ? "habitación" : "habitaciones"} · {totalGuests}{" "}
                  {totalGuests === 1 ? "persona" : "personas"} · {nights}{" "}
                  {nights === 1 ? "noche" : "noches"} · Total estimado: {formatMoney(totalEuro)}
                </p>
                <button
                  className="reservation-modal-submit"
                  type="button"
                  onClick={continueToCheckout}
                  disabled={selectedRooms.length === 0}
                >
                  Continuar al checkout
                </button>
              </>
            )}
          </section>
        )}
        {errorMessage && <p className="reservation-modal-error" role="alert">{errorMessage}</p>}
      </form>
    </dialog>
  );
}