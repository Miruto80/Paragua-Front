import { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faCalendarPlus,
  faCheckCircle,
  faMoneyBillWave,
  faReceipt,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import "../../assets/css/Renewal.css";

function formatMoney(value, currency = "EUR") {
  const num = Number(value || 0);
  if (currency === "VES") {
    return `Bs. ${num.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `€${num.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function addDaysISO(dateString, days) {
  if (!dateString) return "";
  const [y, m, d] = dateString.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function diffDaysISO(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
}

export default function Renewal({
  isOpen,
  rental, // { id, codigo, fecha_entrada, fecha_salida, noches, habitaciones: [{ id, numero, cantidad_personas, precio_por_persona, subtotal }], monto_total }
  tasaCambio = null, // opcional: tasa oficial VES/EUR si cobras en bolívares
  onClose,
  onConfirm, // async (payload) => void
}) {
  const [step, setStep] = useState(1); // 1: fecha, 2: pago
  const [newCheckOut, setNewCheckOut] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("pago_movil");
  const [currency, setCurrency] = useState("EUR");
  const [reference, setReference] = useState("");
  const [bankOrigin, setBankOrigin] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen || !rental) return;
    setStep(1);
    setNewCheckOut(addDaysISO(rental.fecha_salida, 1));
    setPaymentMethod("pago_movil");
    setCurrency(tasaCambio ? "VES" : "EUR");
    setReference("");
    setBankOrigin("");
    setReceiptFile(null);
    setNotes("");
    setErrorMsg("");
    setSubmitting(false);
  }, [isOpen, rental, tasaCambio]);

  const currentCheckOut = rental?.fecha_salida || "";
  const minCheckOut = addDaysISO(currentCheckOut, 1);

  const calculation = useMemo(() => {
    if (!rental) {
      return { extraNights: 0, diffEur: 0, diffVes: 0, roomBreakdown: [] };
    }

    const extraNights = diffDaysISO(currentCheckOut, newCheckOut);
    const rooms = Array.isArray(rental.habitaciones) ? rental.habitaciones : [];

    const roomBreakdown = rooms.map((room) => {
      const guests = Number(room.cantidad_personas || 1);
      const nights = Number(rental.noches || 1);
      const ratePerPerson =
        Number(room.precio_por_persona) > 0
          ? Number(room.precio_por_persona)
          : Number(room.subtotal || 0) / Math.max(1, guests * nights);

      const extraAmount = Number((ratePerPerson * guests * extraNights).toFixed(2));
      return {
        ...room,
        ratePerPerson,
        extraAmount,
      };
    });

    const diffEur = Number(
      roomBreakdown.reduce((acc, r) => acc + r.extraAmount, 0).toFixed(2)
    );
    const rate = Number(tasaCambio || 0);
    const diffVes = rate > 0 ? Number((diffEur * rate).toFixed(2)) : 0;

    return { extraNights, diffEur, diffVes, roomBreakdown };
  }, [rental, currentCheckOut, newCheckOut, tasaCambio]);

  if (!isOpen || !rental) return null;

  const isDigitalPayment = ["pago_movil", "transferencia"].includes(paymentMethod);

  const handleNextStep = (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!newCheckOut || newCheckOut < minCheckOut || calculation.extraNights <= 0) {
      setErrorMsg("Selecciona una fecha de salida posterior a la actual.");
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (isDigitalPayment && !reference.trim()) {
      setErrorMsg("Ingresa el número de referencia del pago.");
      return;
    }

    const payload = {
      alquiler_id: rental.id,
      fecha_salida_anterior: rental.fecha_salida,
      nueva_fecha_salida: newCheckOut,
      noches_adicionales: calculation.extraNights,
      monto_diferencia_eur: calculation.diffEur,
      moneda: currency,
      tasa_cambio: currency === "VES" ? Number(tasaCambio) : null,
      monto_a_pagar:
        currency === "VES" && tasaCambio ? calculation.diffVes : calculation.diffEur,
      metodo_pago: paymentMethod,
      banco_origen: isDigitalPayment ? bankOrigin.trim() || null : null,
      referencia: isDigitalPayment ? reference.trim() : null,
      comprobante: receiptFile,
      observaciones: notes.trim() || null,
    };

    try {
      setSubmitting(true);
      await onConfirm?.(payload);
      onClose?.();
    } catch (err) {
      setErrorMsg(err?.message || "No se pudo procesar la renovación.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="my-res-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="renewal-modal-title"
    >
      <div className="my-res-modal renewal-modal">
        <div className="renewal-modal__head">
          <div>
            <span className="my-reservations-eyebrow">
              Paso {step} de 2 · {rental.codigo || `Alquiler #${rental.id}`}
            </span>
            <h2 id="renewal-modal-title">Renovar estadía</h2>
          </div>

          <button
            type="button"
            className="renewal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar modal de renovación"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <div className="renewal-stepper" aria-hidden="true">
          <div className={`renewal-step ${step >= 1 ? "is-active" : ""}`}>
            <span>1</span> Nueva salida
          </div>
          <div className={`renewal-step ${step >= 2 ? "is-active" : ""}`}>
            <span>2</span> Pagar diferencia
          </div>
        </div>

        {errorMsg && (
          <div className="my-res-alert renewal-alert" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleNextStep} className="renewal-form">
            <div className="renewal-meta-grid">
              <div className="renewal-meta-box">
                <span>Salida actual</span>
                <strong>{rental.fecha_salida}</strong>
              </div>
              <div className="renewal-meta-box">
                <span>Noches extra</span>
                <strong>+{calculation.extraNights}</strong>
              </div>
            </div>

            <label className="renewal-field">
              <span>Nueva fecha de salida</span>
              <input
                type="date"
                min={minCheckOut}
                value={newCheckOut}
                onChange={(e) => setNewCheckOut(e.target.value)}
                required
              />
            </label>

            <div className="my-res-card__summary renewal-breakdown">
              {calculation.roomBreakdown.map((room) => (
                <div key={room.id} className="my-res-summary-row">
                  <span>
                    Hab. {room.numero} ({calculation.extraNights}{" "}
                    {calculation.extraNights === 1 ? "noche" : "noches"})
                  </span>
                  <strong>{formatMoney(room.extraAmount, "EUR")}</strong>
                </div>
              ))}

              <div className="my-res-summary-row is-balance">
                <span>Diferencia estimada</span>
                <strong>{formatMoney(calculation.diffEur, "EUR")}</strong>
              </div>

              {tasaCambio > 0 && (
                <div className="my-res-summary-row">
                  <span>Equivalente aprox. (Tasa {tasaCambio})</span>
                  <strong>{formatMoney(calculation.diffVes, "VES")}</strong>
                </div>
              )}
            </div>

            <div className="my-res-modal__actions">
              <button
                type="button"
                className="my-res-btn"
                onClick={onClose}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="my-res-btn is-primary"
                disabled={calculation.extraNights <= 0}
              >
                <FontAwesomeIcon icon={faCalendarPlus} />
                Continuar al pago
                <FontAwesomeIcon icon={faArrowRight} />
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="renewal-form">
            <div className="renewal-pay-banner">
              <FontAwesomeIcon icon={faMoneyBillWave} />
              <div>
                <span>
                  Nueva salida: <strong>{newCheckOut}</strong> (+{calculation.extraNights}{" "}
                  {calculation.extraNights === 1 ? "noche" : "noches"})
                </span>
                <strong>
                  A pagar:{" "}
                  {currency === "VES" && tasaCambio
                    ? formatMoney(calculation.diffVes, "VES")
                    : formatMoney(calculation.diffEur, "EUR")}
                </strong>
              </div>
            </div>

            <div className="renewal-two-cols">
              <label className="renewal-field">
                <span>Método de pago</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="pago_movil">Pago Móvil</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="efectivo">Efectivo (recepción)</option>
                  <option value="tarjeta">Tarjeta / Punto</option>
                </select>
              </label>

              {tasaCambio > 0 && (
                <label className="renewal-field">
                  <span>Moneda</span>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="VES">VES (Bs.)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </label>
              )}
            </div>

            {isDigitalPayment && (
              <>
                <div className="renewal-two-cols">
                  <label className="renewal-field">
                    <span>Banco origen</span>
                    <input
                      type="text"
                      placeholder="Ej. Banesco, Mercantil"
                      value={bankOrigin}
                      onChange={(e) => setBankOrigin(e.target.value)}
                    />
                  </label>

                  <label className="renewal-field">
                    <span>Referencia</span>
                    <input
                      type="text"
                      placeholder="Ej. 48291044"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <label className="renewal-field">
                  <span>Comprobante (opcional)</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  />
                </label>
              </>
            )}

            <label className="renewal-field">
              <span>Observaciones</span>
              <input
                type="text"
                placeholder="Nota para recepción..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            <div className="my-res-modal__actions">
              <button
                type="button"
                className="my-res-btn"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                <FontAwesomeIcon icon={faArrowLeft} />
                Atrás
              </button>
              <button
                type="submit"
                className="my-res-btn is-primary"
                disabled={submitting}
              >
                <FontAwesomeIcon icon={submitting ? faReceipt : faCheckCircle} />
                {submitting ? "Procesando..." : "Confirmar renovación"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}