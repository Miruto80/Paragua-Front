import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faPlus,
  faTrash,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import api from "../../services/api.js";
import "../../assets/css/ReservationModal.css";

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
  const [candidateRoomId, setCandidateRoomId] = useState("");
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [primaryRoomAvailable, setPrimaryRoomAvailable] = useState(null);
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
  const totalEuro = selectedRooms.reduce(
    (total, selection) =>
      total +
      Number(selection.room.precio_por_persona) *
        selection.cantidad_personas *
        nights,
    0,
  );

  const handleClose = () => {
    setAvailabilityChecked(false);
    setPrimaryRoomAvailable(null);
    setAvailableRooms([]);
    setSelectedRooms([]);
    setCandidateRoomId("");
    setErrorMessage("");
    onClose();
  };

  const resetAvailability = () => {
    setAvailabilityChecked(false);
    setPrimaryRoomAvailable(null);
    setAvailableRooms([]);
    setSelectedRooms([]);
    setCandidateRoomId("");
    setErrorMessage("");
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
    setErrorMessage("");
    resetAvailability();

    if (!room?.id) {
      setErrorMessage("No se pudo identificar la habitación seleccionada.");
      setLoadingAvailability(false);
      return;
    }

    try {
      const { data } = await api.get("/habitaciones/disponibles", {
        params: { fecha_entrada: checkIn, fecha_salida: checkOut },
      });
      const rooms = Array.isArray(data) ? data : [];
      const primaryRoom = rooms.find(({ id }) => Number(id) === Number(room.id));
      setAvailableRooms(rooms);
      setAvailabilityChecked(true);
      setPrimaryRoomAvailable(Boolean(primaryRoom));

      if (!primaryRoom) return;

      setSelectedRooms([{
        room: primaryRoom,
        cantidad_personas: Math.min(Number(capacity) || 1, Number(primaryRoom.capacidad)),
      }]);
      const firstAdditionalRoom = rooms.find(({ id }) => Number(id) !== Number(primaryRoom.id));
      setCandidateRoomId(String(firstAdditionalRoom?.id || ""));
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setLoadingAvailability(false);
    }
  };

  const addSelectedRoom = () => {
    const roomToAdd = availableRooms.find(
      ({ id }) => Number(id) === Number(candidateRoomId),
    );
    if (!roomToAdd || selectedRooms.some(({ room: selected }) => selected.id === roomToAdd.id)) {
      return;
    }
    setSelectedRooms((current) => [
      ...current,
      { room: roomToAdd, cantidad_personas: 1 },
    ]);
    setCandidateRoomId("");
    setErrorMessage("");
  };

  const removeSelectedRoom = (roomId) => {
    if (Number(roomId) === Number(room?.id)) return;
    setSelectedRooms((current) =>
      current.filter(({ room: selected }) => selected.id !== roomId),
    );
  };

  const changeGuestCount = (roomId, guestCount) => {
    setSelectedRooms((current) =>
      current.map((selection) =>
        selection.room.id === roomId
          ? { ...selection, cantidad_personas: Number(guestCount) }
          : selection,
      ),
    );
  };

  const continueToCheckout = () => {
    const reservation = {
      checkIn,
      checkOut,
      primaryRoomId: Number(room.id),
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

  const unselectedRooms = availableRooms.filter(
    ({ id }) => !selectedRooms.some(({ room: selected }) => selected.id === id),
  );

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
          <h2 id="reservation-modal-title">Reserva tu habitación</h2>
          <p>Selecciona tus fechas y verifica la habitación que elegiste.</p>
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
          {loadingAvailability ? "Verificando..." : `Verificar habitación ${room?.numero || ""}`}
        </button>

        {availabilityChecked && (
          <section className="reservation-availability-results" aria-live="polite">
            {primaryRoomAvailable ? (
              <>
                <h3>Habitación {room.numero} disponible</h3>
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
                      disabled={Number(selected.id) === Number(room.id)}
                      onClick={() => removeSelectedRoom(selected.id)}
                    >
                      <FontAwesomeIcon icon={faTrash} aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {unselectedRooms.length > 0 && (
                  <div className="reservation-add-room">
                    <label htmlFor="reservation-room-to-add">Agregar habitación adicional</label>
                    <select
                      id="reservation-room-to-add"
                      value={candidateRoomId}
                      onChange={(event) => setCandidateRoomId(event.target.value)}
                    >
                      <option value="">Selecciona una habitación</option>
                      {unselectedRooms.map((available) => (
                        <option key={available.id} value={available.id}>
                          Hab. {available.numero} · {available.capacidad} personas ·{" "}
                          {formatMoney(available.precio_por_persona)}/persona
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="reservation-add-room-button"
                      onClick={addSelectedRoom}
                      disabled={!candidateRoomId || selectedRooms.length >= 10}
                    >
                      <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
                      Añadir habitación
                    </button>
                    {selectedRooms.length >= 10 && (
                      <small>Se permiten hasta 10 habitaciones por reserva.</small>
                    )}
                  </div>
                )}

                <p className="reservation-modal-price">
                  {nights} {nights === 1 ? "noche" : "noches"} · Total estimado:{" "}
                  {formatMoney(totalEuro)}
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
            ) : (
              <p className="reservation-modal-error" role="alert">
                La habitación {room?.numero ? `N.º ${room.numero}` : "seleccionada"} no está
                disponible para esas fechas. Cambia las fechas para volver a verificarla.
              </p>
            )}
          </section>
        )}
        {errorMessage && <p className="reservation-modal-error" role="alert">{errorMessage}</p>}
      </form>
    </dialog>
  );
}
