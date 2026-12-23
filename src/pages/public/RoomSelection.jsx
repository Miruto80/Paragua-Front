import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faTrash, faUsers } from "@fortawesome/free-solid-svg-icons";
import api from "../../services/api.js";
import "../../assets/css/RoomSelection.css";

const MAX_ROOMS = 10;
const STORAGE_KEY = "reserva-seleccion";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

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

function isValidDate(value) {
  if (!DATE_PATTERN.test(value || "")) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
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

function readStoredSelection() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (
      !parsed ||
      !isValidDate(parsed.entrada) ||
      !isValidDate(parsed.salida) ||
      !Array.isArray(parsed.rooms)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredSelection(value) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // El almacenamiento puede estar bloqueado; la selección solo se pierde al volver atrás.
  }
}

export default function RoomSelection() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [defaultDates] = useState(getDefaultDates);
  const minCheckIn = defaultDates.checkIn;

  const paramCheckIn = searchParams.get("entrada");
  const paramCheckOut = searchParams.get("salida");
  const checkIn = isValidDate(paramCheckIn) && paramCheckIn >= minCheckIn
    ? paramCheckIn
    : defaultDates.checkIn;
  const checkOut = isValidDate(paramCheckOut) && paramCheckOut > checkIn
    ? paramCheckOut
    : addDays(checkIn, 1);
  const nights = getNightCount(checkIn, checkOut);

  const goalInput = searchParams.get("personas") ?? "";
  const goal = Number(goalInput) > 0 ? Number(goalInput) : 0;

  const [selection, setSelection] = useState(() => {
    const roomId = Number(searchParams.get("habitacion"));
    if (Number.isInteger(roomId) && roomId > 0) {
      const people = Number(searchParams.get("capacidad"));
      return [{ id: roomId, cantidad_personas: Number.isInteger(people) && people > 0 ? people : 1 }];
    }
    const stored = readStoredSelection();
    if (stored && stored.entrada === checkIn && stored.salida === checkOut) {
      return stored.rooms
        .map(({ id, cantidad_personas }) => ({
          id: Number(id),
          cantidad_personas: Number(cantidad_personas),
        }))
        .filter(({ id, cantidad_personas }) =>
          Number.isInteger(id) && id > 0 && Number.isInteger(cantidad_personas) && cantidad_personas > 0,
        )
        .slice(0, MAX_ROOMS);
    }
    return [];
  });
  const [availableRooms, setAvailableRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const selectionRef = useRef(selection);

  useEffect(() => {
    selectionRef.current = selection;
  }, [selection]);

  // Deja las fechas en la URL y quita los parámetros de la habitación inicial,
  // para que al volver del checkout se restaure la selección guardada.
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    next.set("entrada", checkIn);
    next.set("salida", checkOut);
    next.delete("habitacion");
    next.delete("capacidad");
    setSearchParams(next, { replace: true });
    // Solo al montar la página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    writeStoredSelection({ entrada: checkIn, salida: checkOut, rooms: selection });
  }, [selection, checkIn, checkOut]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage("");

    api.get("/habitaciones/disponibles", {
      params: { fecha_entrada: checkIn, fecha_salida: checkOut },
    }).then(({ data }) => {
      if (!active) return;
      const rooms = Array.isArray(data) ? data : [];
      const availableIds = new Set(rooms.map(({ id }) => Number(id)));
      const current = selectionRef.current;
      const stillAvailable = current.filter(({ id }) => availableIds.has(id));

      setAvailableRooms(rooms);
      if (stillAvailable.length !== current.length) {
        setSelection(stillAvailable);
        setNotice(
          "Quitamos de tu selección las habitaciones que no están disponibles para estas fechas.",
        );
      } else {
        setNotice("");
      }
    }).catch((error) => {
      if (!active) return;
      setAvailableRooms([]);
      setErrorMessage(getApiErrorMessage(error));
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [checkIn, checkOut]);

  const roomsById = useMemo(
    () => new Map(availableRooms.map((room) => [Number(room.id), room])),
    [availableRooms],
  );

  const selectedRooms = selection
    .filter(({ id }) => roomsById.has(id))
    .map(({ id, cantidad_personas }) => {
      const room = roomsById.get(id);
      return {
        room,
        cantidad_personas: Math.min(Math.max(1, cantidad_personas), Number(room.capacidad)),
      };
    });

  const roomsByCapacity = useMemo(() => {
    const groups = new Map();
    [...availableRooms]
      .sort(
        (first, second) =>
          Number(first.capacidad) - Number(second.capacidad) ||
          String(first.numero).localeCompare(String(second.numero), "es", { numeric: true }),
      )
      .forEach((room) => {
        const key = Number(room.capacidad);
        groups.set(key, [...(groups.get(key) || []), room]);
      });
    return [...groups.entries()];
  }, [availableRooms]);

  const totalGuests = selectedRooms.reduce((total, item) => total + item.cantidad_personas, 0);
  const totalEuro = selectedRooms.reduce(
    (total, item) =>
      total + Number(item.room.precio_por_persona) * item.cantidad_personas * nights,
    0,
  );

  const isSelected = (roomId) => selection.some(({ id }) => id === Number(roomId));

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value === null) next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next, { replace: true });
  };

  const handleCheckInChange = (event) => {
    const value = event.target.value;
    if (!isValidDate(value) || value < minCheckIn) return;
    updateParams({
      entrada: value,
      salida: checkOut > value ? checkOut : addDays(value, 1),
    });
  };

  const handleCheckOutChange = (event) => {
    const value = event.target.value;
    if (!isValidDate(value) || value <= checkIn) return;
    updateParams({ entrada: checkIn, salida: value });
  };

  const handleGoalChange = (event) => {
    updateParams({ personas: event.target.value.replace(/\D/g, "").slice(0, 2) });
  };

  const toggleRoom = (room) => {
    const roomId = Number(room.id);
    if (isSelected(roomId)) {
      setSelection((current) => current.filter(({ id }) => id !== roomId));
      return;
    }
    if (selection.length >= MAX_ROOMS) return;
    setSelection((current) => [...current, { id: roomId, cantidad_personas: 1 }]);
  };

  const changeGuestCount = (roomId, guestCount) => {
    setSelection((current) =>
      current.map((item) =>
        item.id === Number(roomId)
          ? { ...item, cantidad_personas: Number(guestCount) }
          : item,
      ),
    );
  };

  const continueToCheckout = () => {
    if (selectedRooms.length === 0) return;
    navigate("/reserva/checkout", {
      state: {
        checkIn,
        checkOut,
        rooms: selectedRooms.map(({ room, cantidad_personas }) => ({
          id: Number(room.id),
          numero: room.numero,
          capacidad: Number(room.capacidad),
          precio_por_persona: Number(room.precio_por_persona),
          cantidad_personas,
        })),
      },
    });
  };

  const remaining = goal - totalGuests;

  return (
    <main className="room-selection-page">
      <div className="room-selection-container">
        <div className="room-selection-top-card card border-0 shadow-sm p-4 p-md-5 mb-4">
          <header className="room-selection-header">
            <h1>Elige tus habitaciones</h1>
            <p>Selecciona tus fechas y marca las habitaciones que prefieras para tu grupo.</p>
          </header>

          <section className="room-selection-filters" aria-label="Fechas y personas">
            <label>
              <span>
                <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />
                Entrada
              </span>
              <input
                type="date"
                value={checkIn}
                min={minCheckIn}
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
                min={addDays(checkIn, 1)}
                onChange={handleCheckOutChange}
                required
              />
            </label>
            <label>
              <span>
                <FontAwesomeIcon icon={faUsers} aria-hidden="true" />
                ¿Cuántos son? (opcional)
              </span>
              <input
                inputMode="numeric"
                placeholder="Ej. 8"
                value={goalInput}
                onChange={handleGoalChange}
              />
            </label>
          </section>
        </div>

        <div className="room-selection-bottom-card card border-0 shadow-sm p-4 p-md-5">
          <div className="room-selection-layout">
            <section className="room-selection-rooms" aria-live="polite">
              <p className="room-selection-instructions">
                Selecciona las habitaciones disponibles para tu grupo. Puedes elegir varias y luego indicar cuántas personas irán en cada una.
              </p>
              {notice && <p className="room-selection-notice" role="status">{notice}</p>}
              {errorMessage && <p className="room-selection-error" role="alert">{errorMessage}</p>}

              {loading ? (
                <p role="status">Buscando habitaciones disponibles...</p>
              ) : availableRooms.length === 0 ? (
                !errorMessage && (
                  <p className="room-selection-error" role="alert">
                    No hay habitaciones disponibles para esas fechas. Prueba con otras fechas.
                  </p>
                )
              ) : (
                <div className="accordion accordion-flush room-selection-accordion">
                  {roomsByCapacity.map(([roomCapacity, rooms]) => {
                    const hasSelectedRoom = rooms.some(({ id }) => isSelected(id));
                    return (
                      <div className="accordion-item" key={roomCapacity}>
                        <h2
                          className="accordion-header"
                          id={`room-selection-heading-${roomCapacity}`}
                        >
                          <button
                            className={`accordion-button${hasSelectedRoom ? "" : " collapsed"}`}
                            type="button"
                            data-bs-toggle="collapse"
                            data-bs-target={`#room-selection-collapse-${roomCapacity}`}
                            aria-expanded={hasSelectedRoom}
                            aria-controls={`room-selection-collapse-${roomCapacity}`}
                          >
                            Para {roomCapacity} personas · {rooms.length}{" "}
                            {rooms.length === 1 ? "libre" : "libres"}
                          </button>
                        </h2>
                        <div
                          id={`room-selection-collapse-${roomCapacity}`}
                          className={`accordion-collapse collapse${hasSelectedRoom ? " show" : ""}`}
                          aria-labelledby={`room-selection-heading-${roomCapacity}`}
                        >
                          <div className="accordion-body">
                            <div className="room-selection-options">
                              {rooms.map((room) => {
                                const selected = isSelected(room.id);
                                return (
                                  <button
                                    key={room.id}
                                    type="button"
                                    className={`room-selection-option${selected ? " is-selected" : ""}`}
                                    aria-pressed={selected}
                                    disabled={!selected && selection.length >= MAX_ROOMS}
                                    onClick={() => toggleRoom(room)}
                                  >
                                    <strong>Hab. {room.numero}</strong>
                                    <span>{Number(room.piso) === 0 ? "Planta baja" : `Piso ${room.piso}`}</span>
                                    <span>{formatMoney(room.precio_por_persona)}/persona</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <aside className="room-selection-summary" aria-label="Resumen de tu selección">
              <div className="room-selection-summary-head">
                <h2>Tu selección</h2>
                <button
                  type="button"
                  className="room-selection-toggle"
                  aria-expanded={summaryOpen}
                  onClick={() => setSummaryOpen((open) => !open)}
                >
                  {summaryOpen ? "Ocultar detalle" : "Ver detalle"}
                </button>
              </div>

              <div className={`room-selection-list${summaryOpen ? " is-open" : ""}`}>
                {selectedRooms.length === 0 ? (
                  <p className="room-selection-empty">Aún no has elegido habitaciones.</p>
                ) : (
                  selectedRooms.map(({ room, cantidad_personas }) => (
                    <div className="room-selection-item" key={room.id}>
                      <div className="room-selection-item-info">
                        <div className="room-selection-item-heading">
                          <strong>Habitación {room.numero}</strong>
                          <button
                            type="button"
                            className="room-selection-remove"
                            aria-label={`Quitar habitación ${room.numero}`}
                            onClick={() => toggleRoom(room)}
                          >
                            <FontAwesomeIcon icon={faTrash} aria-hidden="true" />
                          </button>
                        </div>
                        <span>{formatMoney(room.precio_por_persona)} por persona/noche</span>
                      </div>
                      <label className="room-selection-guest-control">
                        <span>Personas</span>
                        <select
                          aria-label={`Huéspedes para la habitación ${room.numero}`}
                          value={cantidad_personas}
                          onChange={(event) => changeGuestCount(room.id, event.target.value)}
                        >
                          {Array.from({ length: Number(room.capacidad) }, (_, index) => index + 1)
                            .map((count) => (
                              <option key={count} value={count}>
                                {count} {count === 1 ? "persona" : "personas"}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                  ))
                )}
              </div>

              {goal > 0 && (
                <p
                  className={`room-selection-progress${
                    remaining === 0 ? " is-complete" : remaining < 0 ? " is-over" : ""
                  }`}
                  role="status"
                >
                  Asignadas {totalGuests} de {goal} personas
                  {remaining > 0 && ` · faltan ${remaining}`}
                  {remaining < 0 && ` · hay ${-remaining} de más`}
                </p>
              )}

              <p className="room-selection-totals">
                {selectedRooms.length} {selectedRooms.length === 1 ? "habitación" : "habitaciones"} ·{" "}
                {totalGuests} {totalGuests === 1 ? "persona" : "personas"} · {nights}{" "}
                {nights === 1 ? "noche" : "noches"}
              </p>
              <p className="room-selection-total">Total estimado: {formatMoney(totalEuro)}</p>
              {selection.length >= MAX_ROOMS && (
                <small>Se permiten hasta {MAX_ROOMS} habitaciones por reserva.</small>
              )}

              <button
                type="button"
                className="room-selection-continue"
                disabled={loading || selectedRooms.length === 0}
                onClick={continueToCheckout}
              >
                Continuar al checkout
              </button>
              <Link
                className="room-selection-back room-detail-back-link btn"
                to="/habitaciones"
              >
                Volver a habitaciones
              </Link>
            </aside>
          </div>
        </div>
      </div>
    </main>
  );
}
