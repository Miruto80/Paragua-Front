import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import "../../assets/css/RentalModal.css";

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

function getNightCount(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const [inYear, inMonth, inDay] = checkIn.split("-").map(Number);
  const [outYear, outMonth, outDay] = checkOut.split("-").map(Number);
  const start = Date.UTC(inYear, inMonth - 1, inDay);
  const end = Date.UTC(outYear, outMonth - 1, outDay);
  return Math.max(0, (end - start) / 86400000);
}

function createRoomRow(id) {
  return { id, numero: "", cantidad_personas: "1", precio_por_persona: "" };
}

function formatCurrency(value) {
  return Number(value).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function RentalModal({ show, onClose }) {
  const [step, setStep] = useState(1);
  const stepContentRef = useRef(null);
  const [checkIn, setCheckIn] = useState(() => toDateInputValue(new Date()));
  const [checkOut, setCheckOut] = useState(() =>
    addDays(toDateInputValue(new Date()), 1),
  );
  const [reservationId, setReservationId] = useState("");
  const [conMascota, setConMascota] = useState(false);
  const [guest, setGuest] = useState({
    nombres: "",
    apellidos: "",
    cedula: "",
    telefono: "",
    nacionalidad: "",
    edad: "",
    estado_civil: "",
    ocupacion: "",
    procedencia: "",
    direccion: "",
    vehiculo_numero: "",
  });
  const [rooms, setRooms] = useState([createRoomRow(1)]);
  const [payment, setPayment] = useState({
    metodo_pago: "",
    monto: "",
    referencia: "",
  });
  const [submitNotice, setSubmitNotice] = useState("");

  useEffect(() => {
    if (!show) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
    };
  }, [show, onClose]);

  if (!show) return null;

  const nights = getNightCount(checkIn, checkOut);
  const total = rooms.reduce(
    (sum, room) =>
      sum +
      Number(room.cantidad_personas || 0) *
        Number(room.precio_por_persona || 0) *
        nights,
    0,
  );
  const pendingBalance = Math.max(total - Number(payment.monto || 0), 0);

  const handleGuestChange = (event) => {
    const { name, value } = event.target;
    setGuest((currentGuest) => ({ ...currentGuest, [name]: value }));
    setSubmitNotice("");
  };

  const handleRoomChange = (id, event) => {
    const { name, value } = event.target;
    setRooms((currentRooms) =>
      currentRooms.map((room) =>
        room.id === id ? { ...room, [name]: value } : room,
      ),
    );
    setSubmitNotice("");
  };

  const handleCheckInChange = (event) => {
    const nextCheckIn = event.target.value;
    setCheckIn(nextCheckIn);
    if (!nextCheckIn) {
      setSubmitNotice("");
      return;
    }
    if (nextCheckIn >= checkOut) setCheckOut(addDays(nextCheckIn, 1));
    setSubmitNotice("");
  };

  const handlePaymentChange = (event) => {
    const { name, value } = event.target;
    setPayment((currentPayment) => ({ ...currentPayment, [name]: value }));
    setSubmitNotice("");
  };

  const handleNext = () => {
    const invalidField = stepContentRef.current?.querySelector(":invalid");
    if (invalidField) {
      invalidField.reportValidity();
      return;
    }

    setSubmitNotice("");
    setStep((currentStep) => Math.min(currentStep + 1, 3));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }
    setSubmitNotice(
      "No se guardó ningún dato: la conexión con el backend aún está pendiente.",
    );
  };

  return (
    <div
      className="modal fade show d-block rental-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rental-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl">
        <div className="modal-content">
          <form onSubmit={handleSubmit}>
            <div className="modal-header">
              <div>
                <span className="rental-modal-eyebrow">Hotel La Paragua</span>
                <h2 className="modal-title fs-5" id="rental-modal-title">
                  Registrar alquiler · Check-in
                </h2>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white"
                aria-label="Cerrar"
                onClick={onClose}
              />
            </div>

            <div className="modal-body">

              <ol className="rental-stepper" aria-label="Pasos del registro de alquiler">
                {["Datos del huésped", "Habitación a alquilar", "Forma de pago"].map(
                  (label, index) => {
                    const stepNumber = index + 1;
                    const stepClass =
                      stepNumber === step
                        ? "active"
                        : stepNumber < step
                          ? "complete"
                          : "";

                    return (
                      <li
                        className={stepClass}
                        key={label}
                        aria-current={stepNumber === step ? "step" : undefined}
                      >
                        <span className="rental-step-number">{stepNumber}</span>
                        <span>{label}</span>
                      </li>
                    );
                  },
                )}
              </ol>

              <div ref={stepContentRef}>
              {step === 1 && (
              <section className="rental-form-section" aria-labelledby="guest-section-title">
                <h3 id="guest-section-title">Datos del huésped</h3>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rental-names">Nombres</label>
                    <input
                      id="rental-names"
                      name="nombres"
                      className="form-control"
                      value={guest.nombres}
                      onChange={handleGuestChange}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rental-surnames">Apellidos</label>
                    <input
                      id="rental-surnames"
                      name="apellidos"
                      className="form-control"
                      value={guest.apellidos}
                      onChange={handleGuestChange}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" htmlFor="rental-id">Cédula / documento</label>
                    <input
                      id="rental-id"
                      name="cedula"
                      className="form-control"
                      value={guest.cedula}
                      onChange={handleGuestChange}
                      maxLength={30}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" htmlFor="rental-phone">Teléfono</label>
                    <input
                      id="rental-phone"
                      name="telefono"
                      type="tel"
                      className="form-control"
                      value={guest.telefono}
                      onChange={handleGuestChange}
                      maxLength={30}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" htmlFor="rental-nationality">Nacionalidad</label>
                    <input
                      id="rental-nationality"
                      name="nacionalidad"
                      className="form-control"
                      value={guest.nacionalidad}
                      onChange={handleGuestChange}
                      maxLength={80}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label" htmlFor="rental-age">Edad</label>
                    <input
                      id="rental-age"
                      name="edad"
                      type="number"
                      min="0"
                      max="120"
                      className="form-control"
                      value={guest.edad}
                      onChange={handleGuestChange}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label" htmlFor="rental-civil-status">Estado civil</label>
                    <select
                      id="rental-civil-status"
                      name="estado_civil"
                      className="form-select"
                      value={guest.estado_civil}
                      onChange={handleGuestChange}
                    >
                      <option value="">Seleccionar</option>
                      <option value="soltero">Soltero/a</option>
                      <option value="casado">Casado/a</option>
                      <option value="divorciado">Divorciado/a</option>
                      <option value="viudo">Viudo/a</option>
                      <option value="union_libre">Unión libre</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rental-occupation">Ocupación</label>
                    <input
                      id="rental-occupation"
                      name="ocupacion"
                      className="form-control"
                      value={guest.ocupacion}
                      onChange={handleGuestChange}
                      maxLength={100}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rental-origin">Procedencia</label>
                    <input
                      id="rental-origin"
                      name="procedencia"
                      className="form-control"
                      value={guest.procedencia}
                      onChange={handleGuestChange}
                      maxLength={150}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rental-address">Dirección</label>
                    <input
                      id="rental-address"
                      name="direccion"
                      className="form-control"
                      value={guest.direccion}
                      onChange={handleGuestChange}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rental-vehicle">Vehículo N.º</label>
                    <input
                      id="rental-vehicle"
                      name="vehiculo_numero"
                      className="form-control"
                      value={guest.vehiculo_numero}
                      onChange={handleGuestChange}
                      maxLength={50}
                    />
                  </div>
                  <div className="col-12">
                    <div className="form-check">
                      <input
                        id="rental-pet"
                        type="checkbox"
                        className="form-check-input"
                        checked={conMascota}
                        onChange={(event) => {
                          setConMascota(event.target.checked);
                          setSubmitNotice("");
                        }}
                      />
                      <label className="form-check-label" htmlFor="rental-pet">
                        El huésped viaja con mascota
                      </label>
                    </div>
                  </div>
                </div>
              </section>
              )}

              {step === 2 && (
              <section className="rental-form-section" aria-labelledby="stay-section-title">
                <h3 id="stay-section-title">Habitación a alquilar</h3>
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rental-reservation">
                      Reserva asociada (opcional)
                    </label>
                    <input
                      id="rental-reservation"
                      type="number"
                      min="1"
                      className="form-control"
                      placeholder="N.º de reserva"
                      value={reservationId}
                      onChange={(event) => {
                        setReservationId(event.target.value);
                        setSubmitNotice("");
                      }}
                    />
                    <div className="form-text">
                      Déjalo vacío para un alquiler presencial sin reserva.
                    </div>
                  </div>
                </div>
                <div className="row g-3 mb-4">
                  <div className="col-sm-4">
                    <label className="form-label" htmlFor="rental-check-in">Entrada</label>
                    <input
                      id="rental-check-in"
                      type="date"
                      className="form-control"
                      value={checkIn}
                      onChange={handleCheckInChange}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label" htmlFor="rental-check-out">Salida</label>
                    <input
                      id="rental-check-out"
                      type="date"
                      className="form-control"
                      min={checkIn ? addDays(checkIn, 1) : undefined}
                      value={checkOut}
                      onChange={(event) => {
                        setCheckOut(event.target.value);
                        setSubmitNotice("");
                      }}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label" htmlFor="rental-nights">Noches</label>
                    <input
                      id="rental-nights"
                      className="form-control"
                      value={nights}
                      readOnly
                    />
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <h4 className="h6 mb-0">Habitaciones</h4>
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => {
                      setRooms((currentRooms) => [
                        ...currentRooms,
                        createRoomRow(
                          Math.max(0, ...currentRooms.map((room) => room.id)) + 1,
                        ),
                      ]);
                      setSubmitNotice("");
                    }}
                  >
                    <FontAwesomeIcon icon={faPlus} className="me-2" />
                    Agregar habitación
                  </button>
                </div>

                <div className="d-grid gap-3">
                  {rooms.map((room, index) => {
                    const roomTotal =
                      Number(room.cantidad_personas || 0) *
                      Number(room.precio_por_persona || 0) *
                      nights;

                    return (
                      <div className="rental-room-row" key={room.id}>
                        <div className="row g-3 align-items-end">
                          <div className="col-sm-3">
                            <label className="form-label" htmlFor={`rental-room-number-${room.id}`}>
                              Hab. N.º
                            </label>
                            <input
                              id={`rental-room-number-${room.id}`}
                              name="numero"
                              className="form-control"
                              value={room.numero}
                              onChange={(event) => handleRoomChange(room.id, event)}
                              maxLength={20}
                              required
                            />
                          </div>
                          <div className="col-sm-3">
                            <label className="form-label" htmlFor={`rental-room-guests-${room.id}`}>
                              Personas
                            </label>
                            <input
                              id={`rental-room-guests-${room.id}`}
                              name="cantidad_personas"
                              type="number"
                              className="form-control"
                              min="1"
                              max="7"
                              value={room.cantidad_personas}
                              onChange={(event) => handleRoomChange(room.id, event)}
                              required
                            />
                          </div>
                          <div className="col-sm-3">
                            <label className="form-label" htmlFor={`rental-room-price-${room.id}`}>
                              Precio por persona (Bs.)
                            </label>
                            <input
                              id={`rental-room-price-${room.id}`}
                              name="precio_por_persona"
                              type="number"
                              className="form-control"
                              min="0"
                              step="0.01"
                              value={room.precio_por_persona}
                              onChange={(event) => handleRoomChange(room.id, event)}
                              required
                            />
                          </div>
                          <div className="col-sm-2">
                            <span className="form-label d-block">Total (Bs.)</span>
                            <output className="rental-room-total">
                              {formatCurrency(roomTotal)}
                            </output>
                          </div>
                          <div className="col-sm-1 d-flex justify-content-end">
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              aria-label={`Quitar habitación ${index + 1}`}
                              title="Quitar habitación"
                              disabled={rooms.length === 1}
                              onClick={() => {
                                setRooms((currentRooms) =>
                                  currentRooms.filter((item) => item.id !== room.id),
                                );
                                setSubmitNotice("");
                              }}
                            >
                              <FontAwesomeIcon icon={faTrash} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
              )}

              {step === 2 && (
              <div className="rental-grand-total" aria-live="polite">
                <span>Total del alquiler</span>
                <strong>Bs. {formatCurrency(total)}</strong>
              </div>
              )}

              {step === 3 && (
                <section className="rental-form-section" aria-labelledby="payment-section-title">
                  <h3 id="payment-section-title">Forma de pago</h3>
                  <div className="rental-payment-summary">
                    <span>Total del alquiler</span>
                    <strong>Bs. {formatCurrency(total)}</strong>
                  </div>
                  <div className="row g-3 mt-1">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="rental-payment-method">
                        Método de pago
                      </label>
                      <select
                        id="rental-payment-method"
                        name="metodo_pago"
                        className="form-select"
                        value={payment.metodo_pago}
                        onChange={handlePaymentChange}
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
                      <label className="form-label" htmlFor="rental-payment-amount">
                        Monto recibido (Bs.)
                      </label>
                      <input
                        id="rental-payment-amount"
                        name="monto"
                        type="number"
                        className="form-control"
                        min="0.01"
                        max={total || undefined}
                        step="0.01"
                        value={payment.monto}
                        onChange={handlePaymentChange}
                        required
                      />
                    </div>
                    {payment.metodo_pago === "transferencia" && (
                      <div className="col-12">
                        <label className="form-label" htmlFor="rental-payment-reference">
                          Referencia de transferencia
                        </label>
                        <input
                          id="rental-payment-reference"
                          name="referencia"
                          className="form-control"
                          value={payment.referencia}
                          onChange={handlePaymentChange}
                          maxLength={100}
                        />
                      </div>
                    )}
                  </div>
                  <div className="rental-payment-balance mt-3">
                    <span>Saldo pendiente</span>
                    <strong>Bs. {formatCurrency(pendingBalance)}</strong>
                  </div>
                </section>
              )}
              </div>

              {submitNotice && (
                <p className="alert alert-warning mt-3 mb-0" role="status">
                  {submitNotice}
                </p>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <div className="d-flex gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setSubmitNotice("");
                      setStep((currentStep) => Math.max(currentStep - 1, 1));
                    }}
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="me-2" />
                    Anterior
                  </button>
                )}
                {step < 3 ? (
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={handleNext}
                  >
                    Siguiente paso
                    <FontAwesomeIcon icon={faArrowRight} className="ms-2" />
                  </button>
                ) : (
                  <button type="submit" className="btn btn-dark">
                    Registrar alquiler
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
