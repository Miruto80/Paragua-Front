import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faCheck,
  faCreditCard,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { formatearTelefonoVenezolano } from "../../utils/Telefono.js";

const MAX_HABITACIONES = 10;
const pasos = [
  { titulo: "Estadía", icono: faCalendarDays },
  { titulo: "Huésped", icono: faUser },
  { titulo: "Pago", icono: faCreditCard },
  { titulo: "Resumen", icono: faCheck },
];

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

function getTodayInCaracas() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Caracas",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function getNightCount(checkIn, checkOut) {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  return Math.max(0, (end - start) / 86400000);
}

function roundMoney(value) {
  return Number(Number(value).toFixed(2));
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
    : error?.response?.data?.message || "No se pudo consultar la disponibilidad.";
}

export default function ManualReservationModal({ onClose }) {
  const today = getTodayInCaracas();
  const [step, setStep] = useState(0);
  const [previewReady, setPreviewReady] = useState(false);
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(() => addDays(today, 1));
  const [selectedRooms, setSelectedRooms] = useState([]);
  const [guest, setGuest] = useState({
    nombres: "",
    apellidos: "",
    cedula: "",
    telefono: "",
    email: "",
  });
  const [registerPayment, setRegisterPayment] = useState(false);
  const [payment, setPayment] = useState({
    metodo_pago: "",
    monto: "",
    referencia: "",
  });
  const availabilityEndpoint = checkOut > checkIn
    ? `/habitaciones/disponibles?fecha_entrada=${encodeURIComponent(checkIn)}&fecha_salida=${encodeURIComponent(checkOut)}`
    : null;
  const {
    data: availableRooms,
    loading: loadingAvailability,
    error: availabilityError,
    refetch: refetchAvailability,
  } = useGetFetch(availabilityEndpoint);
  const availableRoomsList = useMemo(
    () => (Array.isArray(availableRooms) ? availableRooms : []),
    [availableRooms],
  );
  const nights = getNightCount(checkIn, checkOut);
  const roomsById = useMemo(
    () => new Map(availableRoomsList.map((room) => [Number(room.id), room])),
    [availableRoomsList],
  );
  const selectedRoomDetails = selectedRooms
    .filter(({ id }) => roomsById.has(Number(id)))
    .map(({ id, guests }) => ({
      room: roomsById.get(Number(id)),
      guests: Math.min(Math.max(1, Number(guests)), Number(roomsById.get(Number(id)).capacidad)),
    }));
  const totalEuro = selectedRoomDetails.reduce(
    (total, { room, guests }) => total + roundMoney(
      Number(room.precio_por_persona) * guests * nights,
    ),
    0,
  );
  const depositEuro = selectedRoomDetails.reduce((total, { room, guests }) => {
    const roomTotal = roundMoney(Number(room.precio_por_persona) * guests * nights);
    return total + roundMoney(roomTotal * 0.2);
  }, 0);
  const effectivePaymentAmount = payment.monto === ""
    ? depositEuro
    : Number(payment.monto);
  const paymentIsValid = !registerPayment || (
    payment.metodo_pago &&
    Number.isFinite(effectivePaymentAmount) &&
    effectivePaymentAmount >= depositEuro &&
    effectivePaymentAmount <= totalEuro
  );
  const progressPercent = ((step + 1) / pasos.length) * 100;

  const toggleRoom = (room) => {
    const roomId = Number(room.id);
    const selected = selectedRooms.some(({ id }) => Number(id) === roomId);
    if (selected) {
      setSelectedRooms((current) => current.filter(({ id }) => Number(id) !== roomId));
      return;
    }
    if (selectedRooms.length >= MAX_HABITACIONES) return;
    setSelectedRooms((current) => [...current, { id: roomId, guests: 1 }]);
  };

  const updateRoomGuestCount = (roomId, guests) => {
    setSelectedRooms((current) => current.map((selection) =>
      Number(selection.id) === Number(roomId)
        ? { ...selection, guests: Number(guests) }
        : selection,
    ));
  };

  const handleCheckInChange = (event) => {
    const nextCheckIn = event.target.value;
    setCheckIn(nextCheckIn);
    if (nextCheckIn >= checkOut) setCheckOut(addDays(nextCheckIn, 1));
    setSelectedRooms([]);
  };

  const handleCheckOutChange = (event) => {
    setCheckOut(event.target.value);
    setSelectedRooms([]);
  };

  const handleNext = (event) => {
    event.preventDefault();
    if (step === 0 && (selectedRoomDetails.length === 0 || loadingAvailability)) return;
    if (step === 2 && !paymentIsValid) return;
    setStep((current) => Math.min(current + 1, pasos.length - 1));
  };

  const canContinue = step === 0
    ? selectedRoomDetails.length > 0 && !loadingAvailability && !availabilityError
    : step === 2
      ? paymentIsValid
      : true;

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
    };
  }, [onClose]);

  return createPortal(
    <>
    <div
      className="modal show d-block"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-reservation-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl">
        <form className="modal-content" onSubmit={handleNext}>
          <div className="modal-header">
            <div>
              <span className="text-muted small">Reservas presenciales</span>
              <h2 className="modal-title fs-5 fw-bold" id="manual-reservation-title">
                Nueva reserva
              </h2>
            </div>
            <button type="button" className="btn-close" aria-label="Cerrar" onClick={onClose} />
          </div>

          <div className="modal-body">
            <div className="alert alert-info py-2" role="note">
              Vista previa: la reserva no se guardará hasta conectar el backend.
            </div>

            <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
              {pasos.map((item, index) => (
                <div
                  className={`d-flex align-items-center gap-2 ${index === step ? "fw-bold text-primary" : "text-muted"}`}
                  key={item.titulo}
                  aria-current={index === step ? "step" : undefined}
                >
                  <span className={`badge rounded-pill ${index <= step ? "text-bg-primary" : "text-bg-secondary"}`}>
                    {index + 1}
                  </span>
                  <FontAwesomeIcon icon={item.icono} aria-hidden="true" />
                  <span className="small">{item.titulo}</span>
                </div>
              ))}
            </div>
            <div
              className="progress mb-4"
              role="progressbar"
              aria-label="Progreso de la reserva"
              aria-valuenow={progressPercent}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div className="progress-bar" style={{ width: `${progressPercent}%` }} />
            </div>

            {step === 0 && (
              <section aria-labelledby="manual-stay-title">
                <h3 className="h6 fw-bold mb-3" id="manual-stay-title">
                  Fechas y habitaciones
                </h3>
                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="manual-check-in">Entrada</label>
                    <input
                      id="manual-check-in"
                      className="form-control"
                      type="date"
                      min={today}
                      value={checkIn}
                      onChange={handleCheckInChange}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="manual-check-out">Salida</label>
                    <input
                      id="manual-check-out"
                      className="form-control"
                      type="date"
                      min={addDays(checkIn, 1)}
                      value={checkOut}
                      onChange={handleCheckOutChange}
                      required
                    />
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <h4 className="h6 fw-semibold mb-0">Habitaciones disponibles</h4>
                  <span className="small text-muted">
                    {nights} {nights === 1 ? "noche" : "noches"} · hasta {MAX_HABITACIONES} habitaciones
                  </span>
                </div>
                {loadingAvailability ? (
                  <p role="status">Consultando disponibilidad...</p>
                ) : availabilityError ? (
                  <div className="alert alert-danger" role="alert">
                    {getApiErrorMessage(availabilityError)}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger ms-2"
                      onClick={() => refetchAvailability()}
                    >
                      Reintentar
                    </button>
                  </div>
                ) : availableRoomsList.length === 0 ? (
                  <p className="alert alert-warning mb-0">
                    No hay habitaciones disponibles para estas fechas.
                  </p>
                ) : (
                  <div className="row g-2">
                    {availableRoomsList.map((room) => {
                      const selected = selectedRooms.some(
                        ({ id }) => Number(id) === Number(room.id),
                      );
                      return (
                        <div className="col-12 col-md-6 col-xl-4" key={room.id}>
                          <article className={`border rounded p-3 h-100 ${selected ? "border-primary bg-primary-subtle" : ""}`}>
                            <div className="d-flex justify-content-between align-items-start gap-2">
                              <div>
                                <strong>Habitación {room.numero}</strong>
                                <div className="small text-muted">
                                  {room.capacidad} personas · {formatMoney(room.precio_por_persona)} por persona/noche
                                </div>
                              </div>
                              <button
                                type="button"
                                className={`btn btn-sm ${selected ? "btn-primary" : "btn-outline-primary"}`}
                                aria-pressed={selected}
                                disabled={!selected && selectedRooms.length >= MAX_HABITACIONES}
                                onClick={() => toggleRoom(room)}
                              >
                                {selected ? "Seleccionada" : "Elegir"}
                              </button>
                            </div>
                            {selected && (
                              <label className="form-label small mt-3 mb-0">
                                Huéspedes
                                <select
                                  className="form-select form-select-sm mt-1"
                                  value={selectedRooms.find(
                                    ({ id }) => Number(id) === Number(room.id),
                                  )?.guests || 1}
                                  onChange={(event) => updateRoomGuestCount(room.id, event.target.value)}
                                >
                                  {Array.from(
                                    { length: Number(room.capacidad) },
                                    (_, index) => index + 1,
                                  ).map((count) => (
                                    <option key={count} value={count}>
                                      {count} {count === 1 ? "persona" : "personas"}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            )}
                          </article>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="d-flex justify-content-between border-top mt-3 pt-3">
                  <span>
                    {selectedRoomDetails.length}{" "}
                    {selectedRoomDetails.length === 1 ? "habitación" : "habitaciones"} seleccionadas
                  </span>
                  <strong>Total estimado: {formatMoney(totalEuro)}</strong>
                </div>
              </section>
            )}

            {step === 1 && (
              <section aria-labelledby="manual-guest-title">
                <h3 className="h6 fw-bold mb-3" id="manual-guest-title">Datos del huésped</h3>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="manual-guest-first-name">Nombres</label>
                    <input
                      id="manual-guest-first-name"
                      className="form-control"
                      value={guest.nombres}
                      onChange={(event) => setGuest((current) => ({
                        ...current,
                        nombres: event.target.value,
                      }))}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="manual-guest-last-name">Apellidos</label>
                    <input
                      id="manual-guest-last-name"
                      className="form-control"
                      value={guest.apellidos}
                      onChange={(event) => setGuest((current) => ({
                        ...current,
                        apellidos: event.target.value,
                      }))}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="manual-guest-id">Cédula</label>
                    <input
                      id="manual-guest-id"
                      className="form-control"
                      value={guest.cedula}
                      onChange={(event) => setGuest((current) => ({
                        ...current,
                        cedula: event.target.value,
                      }))}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="manual-guest-phone">Teléfono</label>
                    <input
                      id="manual-guest-phone"
                      className="form-control"
                      type="tel"
                      placeholder="0412-1234567"
                      value={guest.telefono}
                      onChange={(event) => setGuest((current) => ({
                        ...current,
                        telefono: formatearTelefonoVenezolano(event.target.value),
                      }))}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="manual-guest-email">Correo (opcional)</label>
                    <input
                      id="manual-guest-email"
                      className="form-control"
                      type="email"
                      value={guest.email}
                      onChange={(event) => setGuest((current) => ({
                        ...current,
                        email: event.target.value,
                      }))}
                    />
                  </div>
                </div>
              </section>
            )}

            {step === 2 && (
              <section aria-labelledby="manual-payment-title">
                <h3 className="h6 fw-bold mb-3" id="manual-payment-title">Abono presencial</h3>
                <div className="border rounded p-3 mb-3">
                  <div className="d-flex justify-content-between">
                    <span>Total de la estadía</span>
                    <strong>{formatMoney(totalEuro)}</strong>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>Abono mínimo (20%)</span>
                    <strong>{formatMoney(depositEuro)}</strong>
                  </div>
                </div>
                <div className="form-check mb-3">
                  <input
                    id="manual-register-payment"
                    className="form-check-input"
                    type="checkbox"
                    checked={registerPayment}
                    onChange={(event) => {
                      setRegisterPayment(event.target.checked);
                      if (!event.target.checked) {
                        setPayment({ metodo_pago: "", monto: "", referencia: "" });
                      }
                    }}
                  />
                  <label className="form-check-label" htmlFor="manual-register-payment">
                    Registrar un abono ahora
                  </label>
                </div>
                {registerPayment ? (
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="manual-payment-method">Método de pago</label>
                      <select
                        id="manual-payment-method"
                        className="form-select"
                        value={payment.metodo_pago}
                        onChange={(event) => setPayment((current) => ({
                          ...current,
                          metodo_pago: event.target.value,
                        }))}
                        required
                      >
                        <option value="">Seleccione...</option>
                        <option value="efectivo">Efectivo</option>
                        <option value="transferencia">Transferencia</option>
                        <option value="tarjeta">Tarjeta</option>
                        <option value="otro">Otro</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="manual-payment-amount">Monto recibido (€)</label>
                      <input
                        id="manual-payment-amount"
                        className="form-control"
                        type="number"
                        min={depositEuro}
                        max={totalEuro}
                        step="0.01"
                        value={payment.monto}
                        placeholder={depositEuro.toFixed(2)}
                        onChange={(event) => setPayment((current) => ({
                          ...current,
                          monto: event.target.value,
                        }))}
                      />
                      <small className="text-muted">
                        Si lo dejas vacío, se usará el abono mínimo de {formatMoney(depositEuro)}.
                      </small>
                    </div>
                    {payment.metodo_pago === "transferencia" && (
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="manual-payment-reference">
                          Referencia (opcional)
                        </label>
                        <input
                          id="manual-payment-reference"
                          className="form-control"
                          value={payment.referencia}
                          onChange={(event) => setPayment((current) => ({
                            ...current,
                            referencia: event.target.value,
                          }))}
                        />
                      </div>
                    )}
                    {!paymentIsValid && (
                      <div className="col-12">
                        <p className="text-danger mb-0" role="alert">
                          El abono debe ser igual o mayor al 20% y no superar el total.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted mb-0">
                    La reserva quedaría pendiente de pago. El abono mínimo requerido es del 20%.
                  </p>
                )}
              </section>
            )}

            {step === 3 && (
              <section aria-labelledby="manual-summary-title">
                <h3 className="h6 fw-bold mb-3" id="manual-summary-title">Revisar reserva</h3>
                {previewReady && (
                  <div className="alert alert-warning" role="status">
                    Formulario validado. No se guardó ninguna reserva; la conexión al backend queda pendiente.
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-md-6">
                    <div className="border rounded p-3 h-100">
                      <h4 className="h6 fw-semibold">Huésped</h4>
                      <p className="mb-1">{guest.nombres} {guest.apellidos}</p>
                      <p className="mb-1">Cédula: {guest.cedula}</p>
                      <p className="mb-1">Teléfono: {guest.telefono}</p>
                      {guest.email && <p className="mb-0">Correo: {guest.email}</p>}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="border rounded p-3 h-100">
                      <h4 className="h6 fw-semibold">Estadía</h4>
                      <p className="mb-1">Entrada: {checkIn}</p>
                      <p className="mb-1">Salida: {checkOut}</p>
                      <p className="mb-0">{nights} {nights === 1 ? "noche" : "noches"}</p>
                    </div>
                  </div>
                  <div className="col-12">
                    <div className="border rounded p-3">
                      <h4 className="h6 fw-semibold">Habitaciones</h4>
                      {selectedRoomDetails.map(({ room, guests }) => (
                        <div className="d-flex justify-content-between gap-2" key={room.id}>
                          <span>
                            Habitación {room.numero} · {guests}{" "}
                            {guests === 1 ? "persona" : "personas"}
                          </span>
                          <span>
                            {formatMoney(Number(room.precio_por_persona) * guests * nights)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="col-12">
                    <div className="border rounded p-3">
                      <h4 className="h6 fw-semibold">Pago presencial</h4>
                      <p className="mb-1">Total: {formatMoney(totalEuro)}</p>
                      <p className="mb-1">Abono mínimo: {formatMoney(depositEuro)}</p>
                      <p className="mb-0">
                        {registerPayment
                          ? `Abono a registrar: ${formatMoney(effectivePaymentAmount)} · ${payment.metodo_pago}`
                          : "Sin pago registrado"}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>

          <div className="modal-footer justify-content-between">
            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
              Cancelar
            </button>
            <div className="d-flex gap-2">
              {step > 0 && !previewReady && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setStep((current) => Math.max(current - 1, 0))}
                >
                  Atrás
                </button>
              )}
              {step < pasos.length - 1 ? (
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!canContinue}
                >
                  Continuar
                </button>
              ) : previewReady ? (
                <button type="button" className="btn btn-primary" onClick={onClose}>
                  Cerrar
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() => setPreviewReady(true)}
                >
                  Validar vista previa
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
    <div className="modal-backdrop show" />
    </>,
    document.body,
  );
}
