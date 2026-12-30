import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleCheck,
  faCloudArrowUp,
  faFileImage,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import GuestDataModal from "../../components/GuestModal.jsx";
import api from "../../services/api.js";
import { obtenerTasaEuro } from "../../utils/Tasa.js";
import { formatearTelefonoVenezolano } from "../../utils/Telefono.js";
import qrPaymentImage from "../../assets/img/Hotel/QR.jpeg";
import "../../assets/css/ReservationModal.css";
import "../../assets/css/ReservationCheckout.css";

const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_RECEIPT_SIZE = 5 * 1024 * 1024;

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
    : error?.response?.data?.message || "No se pudo completar la operación.";
}

function hasValidReservation(reservation) {
  return Boolean(
    reservation &&
    /^\d{4}-\d{2}-\d{2}$/.test(reservation.checkIn) &&
    /^\d{4}-\d{2}-\d{2}$/.test(reservation.checkOut) &&
    Array.isArray(reservation.rooms) &&
    reservation.rooms.length > 0
  );
}

export default function ReservationCheckout() {
  const { state: reservation } = useLocation();
  const navigate = useNavigate();
  const hasReservation = hasValidReservation(reservation);
  const hasSession = Boolean(localStorage.getItem("accessToken"));
  const [client, setClient] = useState(null);
  const [clientLoading, setClientLoading] = useState(hasSession);
  const [clientError, setClientError] = useState("");
  const [payment, setPayment] = useState({
    bancoOrigen: "0172",
    referencia: "",
    telefono: "",
    comprobante: null,
    aceptaTerminos: false,
  });
  const [exchangeRate, setExchangeRate] = useState(null);
  const [rateError, setRateError] = useState("");
  const [availabilityConfirmed, setAvailabilityConfirmed] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [loadingAvailability, setLoadingAvailability] = useState(true);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [copyMessage, setCopyMessage] = useState("");
  const [receiptPreview, setReceiptPreview] = useState("");
  const [receiptError, setReceiptError] = useState("");
  const [isDraggingReceipt, setIsDraggingReceipt] = useState(false);
  const receiptInputRef = useRef(null);

  useEffect(() => {
    if (!payment.comprobante) {
      setReceiptPreview("");
      return undefined;
    }

    const previewUrl = URL.createObjectURL(payment.comprobante);
    setReceiptPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [payment.comprobante]);

  useEffect(() => {
    if (!hasReservation) {
      navigate("/habitaciones", { replace: true });
    }
  }, [hasReservation, navigate]);

  useEffect(() => {
    if (!hasSession) return undefined;

    let active = true;
    api.get("/clientes/me").then(({ data }) => {
      if (active) setClient(data);
    }).catch((error) => {
      if (active) {
        setClientError(
          error?.response?.data?.message ||
            "No se pudieron validar los datos de tu sesión.",
        );
      }
    }).finally(() => {
      if (active) setClientLoading(false);
    });

    return () => {
      active = false;
    };
  }, [hasSession]);

  useEffect(() => {
    if (!hasReservation) return undefined;

    let active = true;
    api.get("/habitaciones/disponibles", {
      params: {
        fecha_entrada: reservation.checkIn,
        fecha_salida: reservation.checkOut,
      },
    }).then(({ data }) => {
      if (!active) return;
      const availableIds = new Set(
        (Array.isArray(data) ? data : []).map(({ id }) => Number(id)),
      );
      const unavailableRooms = reservation.rooms.filter(
        ({ id }) => !availableIds.has(Number(id)),
      );
      if (unavailableRooms.length > 0) {
        setAvailabilityError(
          `La habitación ${unavailableRooms.map(({ numero }) => numero).join(", ")} ya no está disponible para esas fechas. Vuelve a seleccionar las fechas y habitaciones.`,
        );
        return;
      }
      setAvailabilityConfirmed(true);
    }).catch((error) => {
      if (active) setAvailabilityError(getApiErrorMessage(error));
    }).finally(() => {
      if (active) setLoadingAvailability(false);
    });

    return () => {
      active = false;
    };
  }, [hasReservation, reservation]);

  useEffect(() => {
    if (!hasReservation) return undefined;

    let active = true;
    obtenerTasaEuro().then((value) => {
      if (!active) return;
      const rate = Number(value);
      if (!Number.isFinite(rate) || rate <= 0) {
        setRateError("No se pudo obtener la tasa oficial del euro. Intenta de nuevo más tarde.");
        return;
      }
      setExchangeRate(rate);
    });

    return () => {
      active = false;
    };
  }, [hasReservation]);

  const nights = hasReservation
    ? getNightCount(reservation.checkIn, reservation.checkOut)
    : 0;
  const totalEuro = hasReservation
    ? reservation.rooms.reduce(
      (total, room) =>
        total +
        roundMoney(
          Number(room.precio_por_persona) *
            Number(room.cantidad_personas) *
            nights,
        ),
      0,
    )
    : 0;
  const depositEuro = hasReservation
    ? reservation.rooms.reduce((total, room) => {
      const roomTotal = roundMoney(
        Number(room.precio_por_persona) *
          Number(room.cantidad_personas) *
          nights,
      );
      return total + roundMoney(roomTotal * 0.2);
    }, 0)
    : 0;
  const remainingEuro = roundMoney(totalEuro - depositEuro);
  const depositBs = exchangeRate && hasReservation
    ? reservation.rooms.reduce((total, room) => {
      const roomTotal = roundMoney(
        Number(room.precio_por_persona) *
          Number(room.cantidad_personas) *
          nights,
      );
      const roomDeposit = roundMoney(roomTotal * 0.2);
      return total + roundMoney(roomDeposit * exchangeRate);
    }, 0)
    : null;
  const depositBsFormatted = depositBs?.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const handleCopyPaymentData = async () => {
    if (!depositBsFormatted) return;

    const paymentDetails = [
      "Banco: Bancamiga",
      "Teléfono: 04245688691",
      "RIF: J-50909733-9",
      `Monto: ${depositBsFormatted} Bs`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(paymentDetails);
      setCopyMessage("Datos de pago copiados.");
    } catch {
      setCopyMessage("No se pudieron copiar los datos. Inténtalo de nuevo.");
    }
  };

  const handleReceiptFile = (file) => {
    if (!file) return;
    if (!RECEIPT_TYPES.includes(file.type)) {
      setReceiptError("Selecciona una imagen JPG, PNG o WEBP.");
      return;
    }
    if (file.size > MAX_RECEIPT_SIZE) {
      setReceiptError("El comprobante no puede superar los 5 MB.");
      return;
    }

    setPayment((current) => ({ ...current, comprobante: file }));
    setReceiptError("");
  };

  const handleReceiptPaste = (event) => {
    const imageItem = Array.from(event.clipboardData.items).find((item) =>
      item.type.startsWith("image/"),
    );
    const pastedImage = imageItem?.getAsFile();
    if (!pastedImage) return;

    event.preventDefault();
    const file = pastedImage.name
      ? pastedImage
      : new File([pastedImage], "comprobante.png", {
          type: pastedImage.type || "image/png",
        });
    handleReceiptFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!availabilityConfirmed || !exchangeRate || !client) return;
    if (!payment.comprobante) {
      setReceiptError("Adjunta el comprobante antes de enviar la reserva.");
      return;
    }

    setLoadingPayment(true);
    setErrorMessage("");
    const payload = new FormData();
    payload.append("cliente", JSON.stringify(client));
    payload.append("fecha_entrada", reservation.checkIn);
    payload.append("fecha_salida", reservation.checkOut);
    payload.append(
      "habitaciones",
      JSON.stringify(
        reservation.rooms.map(({ id, cantidad_personas }) => ({
          habitacion_id: id,
          cantidad_personas,
        })),
      ),
    );
    payload.append("banco_origen", payment.bancoOrigen);
    payload.append("banco_destino", "Bancamiga");
    payload.append("referencia", payment.referencia);
    payload.append("telefono_emisor", payment.telefono);
    payload.append("acepta_terminos", String(payment.aceptaTerminos));
    if (payment.comprobante) payload.append("comprobante", payment.comprobante);

    try {
      await api.post("/reservas", payload);
      setSubmitted(true);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setLoadingPayment(false);
    }
  };

  if (!hasReservation) {
    return (
      <main className="reservation-checkout-page">
        <div className="reservation-checkout-card">
          <p>La información de la reserva no está disponible.</p>
          <Link to="/habitaciones">Elegir habitación</Link>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="reservation-checkout-page">
        <section
          className="reservation-checkout-card reservation-checkout-confirmation"
          aria-labelledby="reservation-success-title"
        >
          <div className="reservation-checkout-success-icon" aria-hidden="true">
            <FontAwesomeIcon icon={faCircleCheck} />
          </div>
          <h1 id="reservation-success-title">Solicitud enviada</h1>
          <p className="reservation-checkout-success-description">
            Completaste el envío de tu solicitud de reserva.
          </p>
          <p className="reservation-modal-success" role="status">
            Tu solicitud y el comprobante del abono del 20% fueron enviados. La reserva
            quedará pendiente hasta que el hotel valide el pago.
          </p>
          <Link className="reservation-checkout-home-link" to="/mis-reservas">
            Volver al inicio
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="reservation-checkout-page">
      <section className="reservation-checkout-card" aria-labelledby="reservation-checkout-title">
        <header className="reservation-checkout-header">
          <span className="reservation-modal-eyebrow">Hotel La Paragua</span>
          <h1 id="reservation-checkout-title">Checkout de reserva</h1>
          <p>Completa tus datos y adjunta el comprobante de Pago Móvil.</p>
        </header>

        {loadingAvailability ? (
          <p role="status">Confirmando nuevamente la disponibilidad...</p>
        ) : availabilityError ? (
          <div className="reservation-modal-error" role="alert">
            {availabilityError}
          </div>
        ) : (
          <p className="reservation-modal-success" role="status">
            Las habitaciones seleccionadas siguen disponibles para esas fechas.
          </p>
        )}

        <GuestDataModal
          show={!hasSession && !client}
          onConfirm={(guestData) => setClient(guestData)}
        />

        {checkoutStep === 1 ? (
          <div className="reservation-checkout-step">
            <section className="reservation-checkout-section">
              <div className="reservation-section-head">
                <h2>Pago Móvil</h2>
                <span>Abono inicial del 20%</span>
              </div>

              <div className="reservation-payment-example" role="note">
                <strong>Datos para realizar el pago</strong>
                <span>Banco: Bancamiga</span>
                <span>Teléfono: 04245688691</span>
                <span>RIF: J-50909733-9</span>
              </div>

              <div className="reservation-payment-actions">
                <button
                  className="reservation-payment-action"
                  type="button"
                  data-bs-toggle="modal"
                  data-bs-target="#reservationQrModal"
                >
                  Ver QR
                </button>
                <button
                  className="reservation-payment-action"
                  type="button"
                  onClick={handleCopyPaymentData}
                  disabled={depositBs === null}
                >
                  Copiar datos de pago
                </button>
              </div>
              {copyMessage && (
                <p className="reservation-payment-copy-status" role="status">
                  {copyMessage}
                </p>
              )}
            </section>

            <section className="reservation-checkout-summary">
              <div className="reservation-section-head">
                <h2>Resumen de la reserva</h2>
                <span>
                  {nights} {nights === 1 ? "noche" : "noches"}
                </span>
              </div>

              <div className="accordion reservation-summary-accordion" id="reservationDetailsAccordion">
                <div className="accordion-item">
                  <h3 className="accordion-header">
                    <button
                      className="accordion-button collapsed"
                      type="button"
                      data-bs-toggle="collapse"
                      data-bs-target="#reservationDetailsCollapse"
                      aria-expanded="false"
                      aria-controls="reservationDetailsCollapse"
                    >
                      Fechas y habitaciones
                    </button>
                  </h3>
                  <div
                    id="reservationDetailsCollapse"
                    className="accordion-collapse collapse"
                    data-bs-parent="#reservationDetailsAccordion"
                  >
                    <div className="accordion-body">
                      <p className="reservation-summary-dates">
                        Entrada: <strong>{reservation.checkIn}</strong> · Salida:{" "}
                        <strong>{reservation.checkOut}</strong>
                      </p>

                      <div className="reservation-summary-items">
                        {reservation.rooms.map((room) => (
                          <p className="reservation-summary-line" key={room.id}>
                            <span>
                              Hab. {room.numero} · {room.cantidad_personas}{" "}
                              {Number(room.cantidad_personas) === 1 ? "persona" : "personas"} × {nights}{" "}
                              {nights === 1 ? "noche" : "noches"}
                            </span>
                            <strong>
                              {formatMoney(
                                Number(room.precio_por_persona) *
                                  Number(room.cantidad_personas) *
                                  nights,
                              )}
                            </strong>
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="reservation-summary-breakdown">
                <div className="reservation-summary-line">
                  <span>Total de la reserva</span>
                  <strong>{formatMoney(totalEuro)}</strong>
                </div>
                <div className="reservation-summary-line is-highlight">
                  <span>Abono requerido (20%)</span>
                  <strong>{formatMoney(depositEuro)}</strong>
                </div>
                <div className="reservation-summary-line is-muted">
                  <span>Saldo pendiente en hotel (80%)</span>
                  <strong>{formatMoney(remainingEuro)}</strong>
                </div>
              </div>

              {exchangeRate ? (
                <div className="reservation-total-bs">
                  <strong>Abono a transferir: {depositBsFormatted} Bs</strong>
                  <span>
                    Tasa oficial: {exchangeRate.toLocaleString("es-VE")} Bs/EUR
                  </span>
                </div>
              ) : (
                <p
                  className="reservation-summary-rate-status"
                  role={rateError ? "alert" : "status"}
                >
                  {rateError || "Consultando tasa oficial del euro..."}
                </p>
              )}
            </section>

            {clientLoading && <p role="status">Validando la sesión del huésped...</p>}
            {clientError && (
              <p className="reservation-modal-error" role="alert">{clientError}</p>
            )}
            {!hasSession && !client && (
              <p role="status">
                Completa tus datos en la ventana para continuar con el abono.
              </p>
            )}

            <button
              className="reservation-modal-submit reservation-checkout-continue"
              type="button"
              onClick={() => setCheckoutStep(2)}
              disabled={
                loadingAvailability ||
                !availabilityConfirmed ||
                !exchangeRate ||
                !client ||
                clientLoading ||
                Boolean(rateError)
              }
            >
              Ya pagué
            </button>
            <button
              className="reservation-modal-back reservation-checkout-back"
              type="button"
              onClick={() => navigate(-1)}
            >
              Volver a habitaciones
            </button>
          </div>
        ) : (
          <form className="reservation-modal-form" onSubmit={handleSubmit}>
            <section className="reservation-checkout-section">
              <div className="reservation-section-head">
                <h2>Datos del pago</h2>
                <span>Abono inicial del 20%</span>
              </div>

              <div className="reservation-checkout-grid">
                <label className="reservation-field">
                  <span>Referencia bancaria</span>
                  <input
                    name="referencia"
                    inputMode="numeric"
                    pattern="[0-9]{4,30}"
                    value={payment.referencia}
                    onChange={(event) => setPayment((current) => ({
                      ...current,
                      referencia: event.target.value.replace(/\D/g, ""),
                    }))}
                    required
                  />
                </label>

                <label className="reservation-field">
                  <span>Teléfono del emisor</span>
                  <input
                    name="telefono"
                    type="tel"
                    inputMode="numeric"
                    placeholder="0412-1234567"
                    pattern="04[0-9]{2}-[0-9]{7}"
                    maxLength={12}
                    value={payment.telefono}
                    onChange={(event) => setPayment((current) => ({
                      ...current,
                      telefono: formatearTelefonoVenezolano(event.target.value),
                    }))}
                    required
                  />
                </label>

                <div className="reservation-field reservation-checkout-wide">
                  <span>Comprobante</span>
                  <div
                    className={`reservation-receipt-dropzone${isDraggingReceipt ? " is-dragging" : ""}${payment.comprobante ? " has-file" : ""}`}
                    onDragEnter={(event) => {
                      event.preventDefault();
                      setIsDraggingReceipt(true);
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDragLeave={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) {
                        setIsDraggingReceipt(false);
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      setIsDraggingReceipt(false);
                      handleReceiptFile(event.dataTransfer.files?.[0]);
                    }}
                    onPaste={handleReceiptPaste}
                    tabIndex={0}
                    aria-label="Zona para adjuntar o pegar el comprobante"
                  >
                    {receiptPreview && payment.comprobante ? (
                      <div className="reservation-receipt-preview">
                        <img src={receiptPreview} alt="Vista previa del comprobante" />
                        <p>
                          <FontAwesomeIcon icon={faFileImage} />
                          <span>{payment.comprobante.name}</span>
                        </p>
                      </div>
                    ) : (
                      <>
                        <FontAwesomeIcon
                          className="reservation-receipt-upload-icon"
                          icon={faCloudArrowUp}
                          aria-hidden="true"
                        />
                        <p>Arrastra una imagen, pégala desde el portapapeles o selecciónala.</p>
                        <small>JPG, PNG o WEBP · Máximo 5 MB</small>
                      </>
                    )}

                    <div className="reservation-receipt-actions">
                      <button
                        className="reservation-receipt-select"
                        type="button"
                        onClick={() => receiptInputRef.current?.click()}
                      >
                        {payment.comprobante ? "Cambiar archivo" : "Seleccionar archivo"}
                      </button>
                      {payment.comprobante && (
                        <button
                          className="reservation-receipt-remove"
                          type="button"
                          onClick={() => {
                            setPayment((current) => ({ ...current, comprobante: null }));
                            if (receiptInputRef.current) receiptInputRef.current.value = "";
                          }}
                        >
                          <FontAwesomeIcon icon={faTrash} />
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={receiptInputRef}
                    className="visually-hidden"
                    type="file"
                    name="comprobante"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      handleReceiptFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                    aria-label="Seleccionar imagen del comprobante"
                  />
                  {receiptError && (
                    <small className="reservation-receipt-error" role="alert">
                      {receiptError}
                    </small>
                  )}
                </div>
              </div>
            </section>

            <div className="reservation-checkout-divider" />

            <label className="reservation-terms reservation-terms-switch">
              <span>
                Confirmo que los datos del pago son correctos y acepto que la reserva
                quede pendiente hasta que el hotel valide el comprobante.
              </span>
              <input
                type="checkbox"
                role="switch"
                name="aceptaTerminos"
                checked={payment.aceptaTerminos}
                onChange={(event) => setPayment((current) => ({
                  ...current,
                  aceptaTerminos: event.target.checked,
                }))}
                required
              />
            </label>

            {errorMessage && (
              <p className="reservation-modal-error" role="alert">{errorMessage}</p>
            )}
            {clientError && (
              <p className="reservation-modal-error" role="alert">{clientError}</p>
            )}

            <button
              className="reservation-modal-submit"
              type="submit"
              disabled={
                loadingPayment ||
                loadingAvailability ||
                !availabilityConfirmed ||
                !exchangeRate ||
                !client ||
                clientLoading ||
                Boolean(rateError)
              }
            >
              {loadingPayment ? "Enviando reserva..." : "Enviar reserva y comprobante"}
            </button>
            <button
              className="reservation-modal-back reservation-checkout-back"
              type="button"
              onClick={() => setCheckoutStep(1)}
            >
              Volver a datos de pago
            </button>
          </form>
        )}

        <div
          className="modal fade"
          id="reservationQrModal"
          tabIndex="-1"
          aria-labelledby="reservationQrModalTitle"
          aria-hidden="true"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content reservation-qr-modal-content">
              <div className="modal-header">
                <h2 className="modal-title" id="reservationQrModalTitle">
                  Código QR de Pago Móvil
                </h2>
              </div>
              <div className="modal-body">
                <img
                  className="reservation-qr-image"
                  src={qrPaymentImage}
                  alt="Código QR para realizar el pago móvil"
                />
              </div>
              <div className="modal-footer">
                <button
                  className="reservation-modal-back"
                  type="button"
                  data-bs-dismiss="modal"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}