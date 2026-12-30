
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

  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + days)
  );

  return date.toISOString().slice(0, 10);
}

function diffDaysISO(startDate, endDate) {
  if (!startDate || !endDate) return 0;

  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return 0;
  }

  return Math.max(
    0,
    Math.round((end - start) / 86400000)
  );
}

export default function Renewal({
  isOpen,
  rental,
  tasaCambio = null,
  onClose,
  onConfirm,
}) {
  const [step, setStep] = useState(1);

  const [newCheckOut, setNewCheckOut] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState("pago_movil");

  const [currency, setCurrency] = useState("EUR");

  const [reference, setReference] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen || !rental) return;

    setStep(1);

    setNewCheckOut(
      addDaysISO(rental.fecha_salida, 1)
    );

    setPaymentMethod("pago_movil");

    setCurrency(
      Number(tasaCambio) > 0 ? "VES" : "EUR"
    );

    setReference("");
    setErrorMsg("");
    setSubmitting(false);
  }, [isOpen, rental, tasaCambio]);

  const currentCheckOut = rental?.fecha_salida || "";

  const minCheckOut = addDaysISO(
    currentCheckOut,
    1
  );

  const calculation = useMemo(() => {
    if (!rental) {
      return {
        extraNights: 0,
        diffEur: 0,
        diffVes: 0,
        roomBreakdown: [],
      };
    }

    const extraNights = diffDaysISO(
      currentCheckOut,
      newCheckOut
    );

    const rooms = Array.isArray(rental.habitaciones)
      ? rental.habitaciones
      : [];

    const roomBreakdown = rooms.map((room) => {
      const guests = Number(
        room.cantidad_personas || 1
      );

      const totalNights = Number(
        rental.noches || 1
      );

      const storedRate = Number(
        room.precio_por_persona
      );

      const ratePerPerson =
        Number.isFinite(storedRate) && storedRate >= 0
          ? storedRate
          : Number(room.monto_total || room.subtotal || 0) /
            Math.max(1, guests * totalNights);

      const extraAmount = Number(
        (
          ratePerPerson *
          guests *
          extraNights
        ).toFixed(2)
      );

      return {
        ...room,
        ratePerPerson,
        extraAmount,
      };
    });

    const diffEur = Number(
      roomBreakdown
        .reduce(
          (total, room) => total + room.extraAmount,
          0
        )
        .toFixed(2)
    );

    const rate = Number(tasaCambio || 0);

    const diffVes =
      rate > 0
        ? Number((diffEur * rate).toFixed(2))
        : 0;

    return {
      extraNights,
      diffEur,
      diffVes,
      roomBreakdown,
    };
  }, [
    rental,
    currentCheckOut,
    newCheckOut,
    tasaCambio,
  ]);

  if (!isOpen || !rental) {
    return null;
  }

  const isDigitalPayment = [
    "pago_movil",
    "transferencia",
  ].includes(paymentMethod);

  const amountToPay =
    currency === "VES"
      ? calculation.diffVes
      : calculation.diffEur;

  const handleNextStep = (event) => {
    event.preventDefault();

    setErrorMsg("");

    if (
      !newCheckOut ||
      newCheckOut < minCheckOut ||
      calculation.extraNights <= 0
    ) {
      setErrorMsg(
        "Selecciona una fecha de salida posterior a la actual."
      );

      return;
    }

    if (calculation.diffEur <= 0) {
      setErrorMsg(
        "No se pudo calcular el importe de la renovación. Verifica las tarifas de las habitaciones."
      );

      return;
    }

    setStep(2);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setErrorMsg("");

    if (!newCheckOut || calculation.extraNights <= 0) {
      setErrorMsg(
        "La fecha de salida seleccionada no es válida."
      );

      return;
    }

    if (isDigitalPayment && !reference.trim()) {
      setErrorMsg(
        "Ingresa el número de referencia del pago."
      );

      return;
    }

    if (currency === "VES" && Number(tasaCambio) <= 0) {
      setErrorMsg(
        "No hay una tasa de cambio válida para realizar el pago en bolívares."
      );

      return;
    }

    if (!onConfirm) {
      setErrorMsg(
        "No se ha configurado la conexión con el servicio de renovación."
      );

      return;
    }

    const payload = {
      fecha_salida: newCheckOut,

      pagos: [
        {
          metodo_pago: paymentMethod,
          monto: amountToPay,
          referencia: isDigitalPayment
            ? reference.trim()
            : "",
          moneda: currency,
        },
      ],
    };

    try {
      setSubmitting(true);

      await onConfirm(payload);

      onClose?.();
    } catch (error) {
      setErrorMsg(
        error?.response?.data?.message ||
        error?.message ||
        "No se pudo procesar la renovación."
      );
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

        {/* ENCABEZADO */}
        <div className="renewal-modal__head">
          <div>
            <span className="my-reservations-eyebrow">
              Paso {step} de 2 ·{" "}
              {rental.codigo || `Alquiler #${rental.id}`}
            </span>

            <h2 id="renewal-modal-title">
              Renovar estadía
            </h2>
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

        {/* INDICADOR DE PASOS */}
        <div
          className="renewal-stepper"
          aria-hidden="true"
        >
          <div
            className={`renewal-step ${
              step >= 1 ? "is-active" : ""
            }`}
          >
            <span>1</span>
            Nueva salida
          </div>

          <div
            className={`renewal-step ${
              step >= 2 ? "is-active" : ""
            }`}
          >
            <span>2</span>
            Registrar pago
          </div>
        </div>

        {/* ERROR */}
        {errorMsg && (
          <div
            className="my-res-alert renewal-alert"
            role="alert"
          >
            <span>{errorMsg}</span>
          </div>
        )}

        {/* PASO 1: FECHA */}
        {step === 1 ? (
          <form
            onSubmit={handleNextStep}
            className="renewal-form"
          >
            <div className="renewal-meta-grid">

              <div className="renewal-meta-box">
                <span>Salida actual</span>

                <strong>
                  {currentCheckOut}
                </strong>
              </div>

              <div className="renewal-meta-box">
                <span>Noches adicionales</span>

                <strong>
                  +{calculation.extraNights}
                </strong>
              </div>

            </div>

            <label className="renewal-field">
              <span>Nueva fecha de salida</span>

              <input
                type="date"
                min={minCheckOut}
                value={newCheckOut}
                onChange={(event) => {
                  setNewCheckOut(event.target.value);
                  setErrorMsg("");
                }}
                required
              />
            </label>

            {/* DESGLOSE POR HABITACIÓN */}
            <div className="my-res-card__summary renewal-breakdown">

              {calculation.roomBreakdown.map(
                (room, index) => (
                  <div
                    key={room.id || room.habitacion_id || index}
                    className="my-res-summary-row"
                  >
                    <span>
                      Hab.{" "}
                      {room.numero ||
                        room.habitacion?.numero ||
                        room.habitacion_id ||
                        room.id}
                      {" "}(
                      {calculation.extraNights}{" "}
                      {calculation.extraNights === 1
                        ? "noche"
                        : "noches"}
                      )
                    </span>

                    <strong>
                      {formatMoney(
                        room.extraAmount,
                        "EUR"
                      )}
                    </strong>
                  </div>
                )
              )}

              <div className="my-res-summary-row is-balance">
                <span>Diferencia estimada</span>

                <strong>
                  {formatMoney(
                    calculation.diffEur,
                    "EUR"
                  )}
                </strong>
              </div>

              {Number(tasaCambio) > 0 && (
                <div className="my-res-summary-row">
                  <span>
                    Equivalente aproximado en bolívares
                  </span>

                  <strong>
                    {formatMoney(
                      calculation.diffVes,
                      "VES"
                    )}
                  </strong>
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
                disabled={
                  calculation.extraNights <= 0 ||
                  calculation.diffEur <= 0
                }
              >
                <FontAwesomeIcon icon={faCalendarPlus} />

                Continuar al pago

                <FontAwesomeIcon icon={faArrowRight} />
              </button>

            </div>
          </form>
        ) : (

          /* PASO 2: PAGO */
          <form
            onSubmit={handleSubmit}
            className="renewal-form"
          >

            <div className="renewal-pay-banner">

              <FontAwesomeIcon icon={faMoneyBillWave} />

              <div>
                <span>
                  Nueva salida:{" "}
                  <strong>{newCheckOut}</strong>

                  {" "}(
                  +{calculation.extraNights}{" "}
                  {calculation.extraNights === 1
                    ? "noche"
                    : "noches"}
                  )
                </span>

                <strong>
                  A pagar:{" "}
                  {formatMoney(
                    amountToPay,
                    currency
                  )}
                </strong>
              </div>

            </div>

            <div className="renewal-two-cols">

              <label className="renewal-field">
                <span>Método de pago</span>

                <select
                  value={paymentMethod}
                  onChange={(event) => {
                    setPaymentMethod(event.target.value);
                    setReference("");
                  }}
                >
                  <option value="pago_movil">
                    Pago Móvil
                  </option>

                  <option value="transferencia">
                    Transferencia
                  </option>

                  <option value="efectivo">
                    Efectivo
                  </option>

                  <option value="tarjeta">
                    Tarjeta / Punto de venta
                  </option>

                  <option value="otro">
                    Otro
                  </option>
                </select>
              </label>

              {Number(tasaCambio) > 0 && (
                <label className="renewal-field">
                  <span>Moneda</span>

                  <select
                    value={currency}
                    onChange={(event) =>
                      setCurrency(event.target.value)
                    }
                  >
                    <option value="VES">
                      VES (Bs.)
                    </option>

                    <option value="EUR">
                      EUR (€)
                    </option>
                  </select>
                </label>
              )}

            </div>

            {isDigitalPayment && (
              <label className="renewal-field">
                <span>Referencia del pago</span>

                <input
                  type="text"
                  placeholder="Ingresa el número de referencia"
                  value={reference}
                  onChange={(event) =>
                    setReference(event.target.value)
                  }
                  maxLength={100}
                  required
                />
              </label>
            )}

            <div className="my-res-card__summary renewal-breakdown">

              <div className="my-res-summary-row">
                <span>Importe adicional en EUR</span>

                <strong>
                  {formatMoney(
                    calculation.diffEur,
                    "EUR"
                  )}
                </strong>
              </div>

              {currency === "VES" && (
                <div className="my-res-summary-row">
                  <span>Tasa de cambio</span>

                  <strong>
                    {Number(tasaCambio).toLocaleString(
                      "es-VE",
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 4,
                      }
                    )}
                  </strong>
                </div>
              )}

              <div className="my-res-summary-row is-balance">
                <span>Total a registrar</span>

                <strong>
                  {formatMoney(
                    amountToPay,
                    currency
                  )}
                </strong>
              </div>

            </div>

            <div className="my-res-modal__actions">

              <button
                type="button"
                className="my-res-btn"
                onClick={() => {
                  setStep(1);
                  setErrorMsg("");
                }}
                disabled={submitting}
              >
                <FontAwesomeIcon icon={faArrowLeft} />

                Atrás
              </button>

              <button
                type="submit"
                className="my-res-btn is-primary"
                disabled={
                  submitting ||
                  amountToPay <= 0
                }
              >
                <FontAwesomeIcon
                  icon={
                    submitting
                      ? faReceipt
                      : faCheckCircle
                  }
                />

                {submitting
                  ? "Procesando..."
                  : "Confirmar renovación"}
              </button>

            </div>

          </form>
        )}

      </div>
    </div>
  );
}
