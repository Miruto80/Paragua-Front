import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { usePostFetch } from "../../hooks/usePostFetch.jsx";
import { formatearTelefonoVenezolano } from "../../utils/Telefono.js";
import "../../assets/css/RentalModal.css";

const MAX_HABITACIONES = 10;
const pasos = ["Estadía", "Huésped", "Pago", "Resumen"];
const ULTIMO_PASO = pasos.length - 1;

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

function getErrorMessage(error) {
  const response = error?.response?.data;
  const validationErrors = response?.errors
    ?.map(({ msg }) => msg)
    .filter(Boolean);

  if (validationErrors?.length) return validationErrors.join(". ");
  return response?.message || "No se pudo completar la operación.";
}

export default function ManualReservationModal({ onClose, onSaved }) {
  const today = getTodayInCaracas();
  const [step, setStep] = useState(0);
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
  const [lookupCedula, setLookupCedula] = useState("");
  const [registerPayment, setRegisterPayment] = useState(false);
  const [payment, setPayment] = useState({
    metodo_pago: "",
    monto: "",
    referencia: "",
  });
  const [submitError, setSubmitError] = useState("");

  const availabilityEndpoint = checkOut > checkIn
    ? `/habitaciones/disponibles?fecha_entrada=${encodeURIComponent(checkIn)}&fecha_salida=${encodeURIComponent(checkOut)}`
    : null;
  const {
    data: availableRooms,
    loading: loadingAvailability,
    error: availabilityError,
    refetch: refetchAvailability,
  } = useGetFetch(availabilityEndpoint);
  const {
    data: clientLookup,
    loading: clientLoading,
    error: clientError,
    refetch: refetchClient,
  } = useGetFetch(
    lookupCedula
      ? `/clientes/cedula/${encodeURIComponent(lookupCedula)}`
      : null,
  );
  const { post, loading: submitting } = usePostFetch("/reservas/presencial");

  const availableRoomsList = useMemo(
    () => (Array.isArray(availableRooms) ? availableRooms : []),
    [availableRooms],
  );
  const roomsById = useMemo(
    () => new Map(availableRoomsList.map((room) => [Number(room.id), room])),
    [availableRoomsList],
  );
  const roomsByCapacity = useMemo(() => {
    const groups = new Map();
    [...availableRoomsList]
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
  }, [availableRoomsList]);

  const nights = getNightCount(checkIn, checkOut);
  const roomLines = selectedRooms
    .filter(({ id }) => roomsById.has(Number(id)))
    .map(({ id, guests }) => {
      const room = roomsById.get(Number(id));
      const guestCount = Math.min(Math.max(1, Number(guests)), Number(room.capacidad));
      const total = roundMoney(Number(room.precio_por_persona) * guestCount * nights);
      return { room, guests: guestCount, total, deposit: roundMoney(total * 0.2) };
    });
  const totalEuro = roundMoney(roomLines.reduce((sum, line) => sum + line.total, 0));
  const depositEuro = roundMoney(roomLines.reduce((sum, line) => sum + line.deposit, 0));
  const totalGuests = roomLines.reduce((sum, line) => sum + line.guests, 0);

  const depositCents = Math.round(depositEuro * 100);
  const totalCents = Math.round(totalEuro * 100);
  const amountCents = payment.monto === ""
    ? depositCents
    : Math.round(Number(payment.monto) * 100);
  const effectivePaymentAmount = amountCents / 100;
  const paymentIsValid = !registerPayment || Boolean(
    payment.metodo_pago &&
    Number.isFinite(amountCents) &&
    amountCents >= depositCents &&
    amountCents <= totalCents,
  );
  const pendingBalance = Math.max(
    totalEuro - (registerPayment && paymentIsValid ? effectivePaymentAmount : 0),
    0,
  );

  const normalizedCedula = guest.cedula.trim();
  const searchedCedula = lookupCedula === normalizedCedula;
  const existingClient =
    searchedCedula &&
    !clientLoading &&
    !clientError &&
    clientLookup?.cedula?.trim() === normalizedCedula
      ? clientLookup
      : null;
  const clientNotFound =
    searchedCedula &&
    !clientLoading &&
    clientError?.response?.status === 404;
  const clientSearchReady = Boolean(existingClient || clientNotFound);
  const guestData = existingClient
    ? {
      ...guest,
      nombres: existingClient.nombres || "",
      apellidos: existingClient.apellidos || "",
      telefono: existingClient.telefono || "",
      email: existingClient.email || "",
    }
    : guest;

  const canContinue = step === 0
    ? roomLines.length > 0 && !loadingAvailability && !availabilityError
    : step === 1
      ? clientSearchReady
      : step === 2
        ? paymentIsValid
        : true;

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
    };
  }, [onClose, submitting]);

  const isSelected = (roomId) =>
    selectedRooms.some(({ id }) => Number(id) === Number(roomId));

  const toggleRoom = (room) => {
    const roomId = Number(room.id);
    if (isSelected(roomId)) {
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

  const handleGuestChange = (event) => {
    const { name, value } = event.target;
    if (name === "cedula") {
      setLookupCedula("");
      setGuest((current) => ({
        ...current,
        cedula: value.replace(/\D/g, ""),
        nombres: "",
        apellidos: "",
        telefono: "",
        email: "",
      }));
      return;
    }
    setGuest((current) => ({
      ...current,
      [name]: name === "telefono" ? formatearTelefonoVenezolano(value) : value,
    }));
  };

  const handleLookupClient = () => {
    const cedula = guest.cedula.trim();
    if (!cedula || clientLoading) return;
    if (cedula === lookupCedula) {
      refetchClient();
      return;
    }
    setLookupCedula(cedula);
  };

  const goToStep = (nextStep) => {
    setSubmitError("");
    setStep(Math.min(Math.max(nextStep, 0), ULTIMO_PASO));
  };

  const handleNext = (event) => {
    event.preventDefault();
    if (step >= ULTIMO_PASO || !canContinue) return;
    goToStep(step + 1);
  };

  const handleRegister = async () => {
    if (submitting || roomLines.length === 0) return;
    setSubmitError("");

    const email = guestData.email.trim();
    const payload = {
      cliente: {
        nombres: guestData.nombres.trim(),
        apellidos: guestData.apellidos.trim(),
        cedula: guestData.cedula.trim(),
        telefono: guestData.telefono.trim(),
        ...(email ? { email } : {}),
      },
      fecha_entrada: checkIn,
      fecha_salida: checkOut,
      habitaciones: roomLines.map(({ room, guests }) => ({
        habitacion_id: Number(room.id),
        cantidad_personas: guests,
      })),
    };
    if (registerPayment) {
      const reference = payment.referencia.trim();
      payload.pago = {
        metodo_pago: payment.metodo_pago,
        monto: effectivePaymentAmount,
        ...(payment.metodo_pago === "transferencia" && reference
          ? { referencia: reference }
          : {}),
      };
    }

    try {
      await post(payload);
      await onSaved?.();
      onClose();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    }
  };

  return createPortal(
    <>
      <div
        className="modal fade show d-block rental-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-reservation-title"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !submitting) onClose();
        }}
      >
        <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl">
          <div className="modal-content">
            <form onSubmit={handleNext}>
              <div className="modal-header">
                <div>
                  <span className="rental-modal-eyebrow">Hotel La Paragua</span>
                  <h2 className="modal-title fs-5" id="manual-reservation-title">
                    Nueva reserva presencial
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  aria-label="Cerrar"
                  onClick={onClose}
                  disabled={submitting}
                />
              </div>

              <div className="modal-body">
                <ol className="rental-stepper" aria-label="Pasos de la reserva presencial">
                  {pasos.map((label, index) => {
                    const stepClass = index === step
                      ? "active"
                      : index < step
                        ? "complete"
                        : "";
                    return (
                      <li
                        className={stepClass}
                        key={label}
                        aria-current={index === step ? "step" : undefined}
                      >
                        <span className="rental-step-number">{index + 1}</span>
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ol>

                {step === 0 && (
                  <>
                    <section className="rental-form-section" aria-labelledby="manual-stay-title">
                      <h3 id="manual-stay-title">Fechas y habitaciones</h3>
                      <div className="row g-3 mb-4">
                        <div className="col-sm-4">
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
                        <div className="col-sm-4">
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
                        <div className="col-sm-4">
                          <label className="form-label" htmlFor="manual-nights">Noches</label>
                          <input
                            id="manual-nights"
                            className="form-control"
                            value={nights}
                            readOnly
                          />
                        </div>
                      </div>

                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <h4 className="h6 mb-0">Habitaciones disponibles</h4>
                        <span className="small text-muted">
                          Hasta {MAX_HABITACIONES} habitaciones por reserva
                        </span>
                      </div>

                      {loadingAvailability ? (
                        <p role="status">Consultando disponibilidad...</p>
                      ) : availabilityError ? (
                        <div
                          className="alert alert-danger d-flex justify-content-between align-items-center gap-2"
                          role="alert"
                        >
                          <span>{getErrorMessage(availabilityError)}</span>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => refetchAvailability()}
                          >
                            Reintentar
                          </button>
                        </div>
                      ) : availableRoomsList.length === 0 ? (
                        <p className="alert alert-info" role="status">
                          No hay habitaciones disponibles para estas fechas.
                        </p>
                      ) : (
                        <div className="rental-guest-block">
                          {roomsByCapacity.map(([capacity, rooms]) => (
                            <div className="mb-3" key={capacity}>
                              <h5 className="h6 fw-semibold mb-2">
                                Para {capacity} personas{" "}
                                <span className="text-muted fw-normal">
                                  · {rooms.length} {rooms.length === 1 ? "libre" : "libres"}
                                </span>
                              </h5>
                              <div className="d-flex flex-wrap gap-2">
                                {rooms.map((room) => {
                                  const selected = isSelected(room.id);
                                  return (
                                    <button
                                      key={room.id}
                                      type="button"
                                      className={`btn btn-sm ${selected ? "btn-dark" : "btn-outline-dark"}`}
                                      aria-pressed={selected}
                                      disabled={!selected && selectedRooms.length >= MAX_HABITACIONES}
                                      onClick={() => toggleRoom(room)}
                                    >
                                      Hab. {room.numero}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {roomLines.length > 0 && (
                        <>
                          <h4 className="h6 mt-4 mb-3">Habitaciones seleccionadas</h4>
                          <div className="d-grid gap-3">
                            {roomLines.map(({ room, guests, total }) => (
                              <div className="rental-room-row" key={room.id}>
                                <div className="row g-3 align-items-end">
                                  <div className="col-sm-3">
                                    <span className="form-label d-block">Hab. N.º</span>
                                    <output className="rental-room-total">
                                      {room.numero} · cap. {room.capacidad}
                                    </output>
                                  </div>
                                  <div className="col-sm-3">
                                    <label
                                      className="form-label"
                                      htmlFor={`manual-room-guests-${room.id}`}
                                    >
                                      Personas
                                    </label>
                                    <select
                                      id={`manual-room-guests-${room.id}`}
                                      className="form-select"
                                      value={guests}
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
                                  </div>
                                  <div className="col-sm-3">
                                    <span className="form-label d-block">Precio por persona (€)</span>
                                    <output className="rental-room-total">
                                      {formatMoney(room.precio_por_persona)}
                                    </output>
                                  </div>
                                  <div className="col-sm-2">
                                    <span className="form-label d-block">Total (€)</span>
                                    <output className="rental-room-total">
                                      {formatMoney(total)}
                                    </output>
                                  </div>
                                  <div className="col-sm-1 d-flex justify-content-end">
                                    <button
                                      type="button"
                                      className="btn btn-outline-danger"
                                      aria-label={`Quitar habitación ${room.numero}`}
                                      title="Quitar habitación"
                                      onClick={() => toggleRoom(room)}
                                    >
                                      <FontAwesomeIcon icon={faTrash} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </section>

                    <div className="rental-grand-total" aria-live="polite">
                      <span>
                        Total de la reserva · {roomLines.length}{" "}
                        {roomLines.length === 1 ? "habitación" : "habitaciones"} · {totalGuests}{" "}
                        {totalGuests === 1 ? "persona" : "personas"}
                      </span>
                      <strong>{formatMoney(totalEuro)}</strong>
                    </div>
                  </>
                )}

                {step === 1 && (
                  <section className="rental-form-section" aria-labelledby="manual-guest-title">
                    <h3 id="manual-guest-title">Datos del huésped</h3>
                    <div className="rental-guest-block rental-guest-search">
                      <h4>Identificación</h4>
                      <div className="row g-3 align-items-end">
                        <div className="col-md-6">
                          <label className="form-label" htmlFor="manual-guest-id">
                            Cédula / documento
                          </label>
                          <input
                            id="manual-guest-id"
                            name="cedula"
                            className="form-control"
                            inputMode="numeric"
                            value={guest.cedula}
                            onChange={handleGuestChange}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                handleLookupClient();
                              }
                            }}
                            maxLength={30}
                            required
                          />
                        </div>
                        <div className="col-md-4 col-lg-3">
                          <button
                            type="button"
                            className="btn btn-outline-primary w-100"
                            onClick={handleLookupClient}
                            disabled={clientLoading || !guest.cedula.trim()}
                          >
                            {clientLoading ? "Buscando..." : "Buscar cliente"}
                          </button>
                        </div>
                        {existingClient && (
                          <div className="col-12">
                            <p className="alert alert-success mb-0" role="status">
                              Cliente encontrado. Sus datos se cargaron automáticamente.
                            </p>
                          </div>
                        )}
                        {clientNotFound && (
                          <div className="col-12">
                            <p className="alert alert-info mb-0" role="status">
                              No hay un cliente registrado con esa cédula. Completa sus datos.
                            </p>
                          </div>
                        )}
                        {clientError && !clientNotFound && searchedCedula && (
                          <div className="col-12">
                            <p className="alert alert-danger mb-0" role="alert">
                              {getErrorMessage(clientError)}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {clientSearchReady ? (
                      <div className="rental-guest-block">
                        <h4>Datos personales y contacto</h4>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label" htmlFor="manual-guest-first-name">
                              Nombres
                            </label>
                            <input
                              id="manual-guest-first-name"
                              name="nombres"
                              className="form-control"
                              value={guestData.nombres}
                              onChange={handleGuestChange}
                              maxLength={100}
                              readOnly={Boolean(existingClient)}
                              required
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label" htmlFor="manual-guest-last-name">
                              Apellidos
                            </label>
                            <input
                              id="manual-guest-last-name"
                              name="apellidos"
                              className="form-control"
                              value={guestData.apellidos}
                              onChange={handleGuestChange}
                              maxLength={100}
                              readOnly={Boolean(existingClient)}
                              required
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label" htmlFor="manual-guest-phone">
                              Teléfono
                            </label>
                            <input
                              id="manual-guest-phone"
                              name="telefono"
                              type="tel"
                              className="form-control"
                              placeholder="0412-1234567"
                              pattern="04[0-9]{2}-?[0-9]{7}"
                              value={guestData.telefono}
                              onChange={handleGuestChange}
                              maxLength={30}
                              readOnly={Boolean(existingClient)}
                              required
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label" htmlFor="manual-guest-email">
                              Correo (opcional)
                            </label>
                            <input
                              id="manual-guest-email"
                              name="email"
                              type="email"
                              className="form-control"
                              value={guestData.email}
                              onChange={handleGuestChange}
                              maxLength={120}
                              readOnly={Boolean(existingClient)}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="form-text mb-0">
                        Busca la cédula para cargar los datos del huésped.
                      </p>
                    )}
                  </section>
                )}

                {step === 2 && (
                  <section className="rental-form-section" aria-labelledby="manual-payment-title">
                    <h3 id="manual-payment-title">Abono presencial</h3>
                    <div className="rental-payment-summary">
                      <span>Total de la reserva</span>
                      <strong>{formatMoney(totalEuro)}</strong>
                    </div>
                    <div className="rental-payment-summary mt-2">
                      <span>Abono mínimo (20%)</span>
                      <strong>{formatMoney(depositEuro)}</strong>
                    </div>
                    <div className="form-check mt-3">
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
                      <>
                        <div className="row g-3 mt-1">
                          <div className="col-md-6">
                            <label className="form-label" htmlFor="manual-payment-method">
                              Método de pago
                            </label>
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
                              <option value="">Seleccionar método</option>
                              <option value="efectivo">Efectivo</option>
                              <option value="transferencia">Transferencia</option>
                              <option value="tarjeta">Tarjeta</option>
                              <option value="otro">Otro</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label" htmlFor="manual-payment-amount">
                              Monto recibido (€)
                            </label>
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
                            <div className="col-12">
                              <label className="form-label" htmlFor="manual-payment-reference">
                                Referencia de transferencia (opcional)
                              </label>
                              <input
                                id="manual-payment-reference"
                                className="form-control"
                                value={payment.referencia}
                                maxLength={100}
                                onChange={(event) => setPayment((current) => ({
                                  ...current,
                                  referencia: event.target.value,
                                }))}
                              />
                            </div>
                          )}
                        </div>
                        {!paymentIsValid && (
                          <p className="alert alert-danger mt-3 mb-0" role="alert">
                            Elige el método de pago. El abono debe ser igual o mayor al 20% y no superar el total.
                          </p>
                        )}
                        <div className="rental-payment-balance mt-3">
                          <span>Saldo pendiente</span>
                          <strong>{formatMoney(pendingBalance)}</strong>
                        </div>
                      </>
                    ) : (
                      <p className="form-text mb-0 mt-2">
                        La reserva quedará pendiente hasta que se confirme el abono mínimo del 20%.
                      </p>
                    )}
                  </section>
                )}

                {step === 3 && (
                  <section className="rental-form-section" aria-labelledby="manual-summary-title">
                    <h3 id="manual-summary-title">Revisar reserva</h3>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <div className="rental-guest-block h-100">
                          <h4>Huésped</h4>
                          <p className="mb-1">{guestData.nombres} {guestData.apellidos}</p>
                          <p className="mb-1">Cédula: {guestData.cedula}</p>
                          <p className="mb-1">Teléfono: {guestData.telefono}</p>
                          {guestData.email && <p className="mb-0">Correo: {guestData.email}</p>}
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div className="rental-guest-block h-100">
                          <h4>Estadía</h4>
                          <p className="mb-1">Entrada: {checkIn}</p>
                          <p className="mb-1">Salida: {checkOut}</p>
                          <p className="mb-0">{nights} {nights === 1 ? "noche" : "noches"}</p>
                        </div>
                      </div>
                      <div className="col-12">
                        <div className="rental-guest-block">
                          <h4>Habitaciones</h4>
                          {roomLines.map(({ room, guests, total }) => (
                            <div className="d-flex justify-content-between gap-2" key={room.id}>
                              <span>
                                Habitación {room.numero} · {guests}{" "}
                                {guests === 1 ? "persona" : "personas"}
                              </span>
                              <span>{formatMoney(total)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="col-12">
                        <div className="rental-guest-block">
                          <h4>Pago presencial</h4>
                          <p className="mb-1">Total: {formatMoney(totalEuro)}</p>
                          <p className="mb-1">Abono mínimo: {formatMoney(depositEuro)}</p>
                          <p className="mb-0">
                            {registerPayment
                              ? `Abono a registrar: ${formatMoney(effectivePaymentAmount)} · ${payment.metodo_pago}`
                              : "Sin pago registrado: la reserva quedará pendiente."}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {submitError && (
                  <p className="alert alert-danger mt-3 mb-0" role="alert">
                    {submitError}
                  </p>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onClose}
                  disabled={submitting}
                >
                  Cancelar
                </button>
                <div className="d-flex gap-2">
                  {step > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={submitting}
                      onClick={() => goToStep(step - 1)}
                    >
                      <FontAwesomeIcon icon={faArrowLeft} className="me-2" />
                      Anterior
                    </button>
                  )}
                  {step < ULTIMO_PASO ? (
                    <button
                      key="next-step"
                      type="submit"
                      className="btn btn-dark"
                      disabled={!canContinue}
                    >
                      Siguiente paso
                      <FontAwesomeIcon icon={faArrowRight} className="ms-2" />
                    </button>
                  ) : (
                    <button
                      key="register-reservation"
                      type="button"
                      className="btn btn-dark"
                      disabled={submitting || roomLines.length === 0}
                      onClick={handleRegister}
                    >
                      {submitting ? "Registrando..." : "Registrar reserva"}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>,
    document.body,
  );
}