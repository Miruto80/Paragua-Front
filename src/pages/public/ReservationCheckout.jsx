import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import GuestDataModal from "../../components/GuestModal.jsx";
import api from "../../services/api.js";
import { obtenerTasaEuro } from "../../utils/Tasa.js";
import "../../assets/css/ReservationModal.css";
import "../../assets/css/ReservationCheckout.css";

const BANCOS_VENEZUELA = [
  { codigo: "0102", nombre: "0102 - Banco de Venezuela" },
  { codigo: "0105", nombre: "0105 - Mercantil" },
  { codigo: "0134", nombre: "0134 - Banesco" },
  { codigo: "0108", nombre: "0108 - Provincial" },
  { codigo: "0163", nombre: "0163 - Banco del Tesoro" },
];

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
    Number(reservation.primaryRoomId) > 0 &&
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
    bancoOrigen: "",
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
      if (!availableIds.has(Number(reservation.primaryRoomId))) {
        setAvailabilityError("La habitación seleccionada ya no está disponible.");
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!availabilityConfirmed || !exchangeRate || !client) return;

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
    payload.append("banco_destino", "0000 - Banco de ejemplo (solo pruebas)");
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
        <section className="reservation-checkout-card">
          <h1>Solicitud enviada</h1>
          <p className="reservation-modal-success" role="status">
            Tu solicitud y el comprobante del abono del 20% fueron enviados. La reserva
            quedará pendiente hasta que el hotel valide el pago.
          </p>
          <Link className="reservation-checkout-home-link" to="/">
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

        <form className="reservation-modal-form" onSubmit={handleSubmit}>
          <section className="reservation-checkout-section">
            <h2>Pago Móvil</h2>
            <div className="reservation-payment-example" role="note">
              <strong>Datos de prueba; no realices transferencias.</strong>
              <span>Banco: 0000 - Banco de ejemplo</span>
              <span>Titular: Hotel La Paragua (datos ficticios)</span>
              <span>Teléfono: 0000-0000000 · Cédula: V-00000000</span>
            </div>
            <div className="reservation-checkout-grid">
              <label>
                Banco de origen
                <select
                  name="bancoOrigen"
                  value={payment.bancoOrigen}
                  onChange={(event) => setPayment((current) => ({
                    ...current,
                    bancoOrigen: event.target.value,
                  }))}
                  required
                >
                  <option value="">Seleccione...</option>
                  {BANCOS_VENEZUELA.map(({ codigo, nombre }) => (
                    <option key={codigo} value={nombre}>{nombre}</option>
                  ))}
                </select>
              </label>
              <label>
                Referencia bancaria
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
              <label>
                Teléfono del emisor
                <input
                  name="telefono"
                  type="tel"
                  placeholder="0412-1234567"
                  pattern="04[0-9]{2}-[0-9]{7}"
                  value={payment.telefono}
                  onChange={(event) => setPayment((current) => ({
                    ...current,
                    telefono: event.target.value,
                  }))}
                  required
                />
              </label>
              <label>
                Comprobante
                <input
                  type="file"
                  name="comprobante"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => setPayment((current) => ({
                    ...current,
                    comprobante: event.target.files?.[0] || null,
                  }))}
                  required
                />
                <small>JPG, PNG o WEBP. Máximo 5 MB.</small>
              </label>
            </div>
          </section>

          <section className="reservation-checkout-summary">
            <h2>Resumen de la reserva</h2>
            <p>
              Entrada: {reservation.checkIn} · Salida: {reservation.checkOut} ·{" "}
              {nights} {nights === 1 ? "noche" : "noches"}
            </p>
            {reservation.rooms.map((room) => (
              <p key={room.id}>
                Hab. {room.numero}: {room.cantidad_personas}{" "}
                {Number(room.cantidad_personas) === 1 ? "persona" : "personas"} × {nights} noches ·{" "}
                {formatMoney(
                  Number(room.precio_por_persona) *
                    Number(room.cantidad_personas) *
                    nights,
                )}
              </p>
            ))}
            <strong>Total de la reserva: {formatMoney(totalEuro)}</strong>
            <strong>Abono requerido (20%): {formatMoney(depositEuro)}</strong>
            <strong>Saldo pendiente (80%): {formatMoney(remainingEuro)}</strong>
            {exchangeRate ? (
              <strong className="reservation-total-bs">
                Abono a transferir: {depositBs.toLocaleString("es-VE", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                Bs · Tasa oficial: {exchangeRate.toLocaleString("es-VE")} Bs/EUR
              </strong>
            ) : (
              <p role={rateError ? "alert" : "status"}>
                {rateError || "Consultando tasa oficial del euro..."}
              </p>
            )}
          </section>

          <label className="reservation-terms">
            <input
              type="checkbox"
              name="aceptaTerminos"
              checked={payment.aceptaTerminos}
              onChange={(event) => setPayment((current) => ({
                ...current,
                aceptaTerminos: event.target.checked,
              }))}
              required
            />
            Confirmo que los datos del pago son correctos y acepto que la reserva quede
            pendiente hasta que el hotel valide el comprobante.
          </label>

          {errorMessage && <p className="reservation-modal-error" role="alert">{errorMessage}</p>}
          {clientLoading && (
            <p role="status">Validando la sesión del huésped...</p>
          )}
          {clientError && (
            <p className="reservation-modal-error" role="alert">{clientError}</p>
          )}
          {!hasSession && !client && (
            <p role="status">Completa tus datos en la ventana para continuar con el abono.</p>
          )}
          <div className="reservation-checkout-actions">
            <button
              className="reservation-modal-back"
              type="button"
              onClick={() => navigate(-1)}
            >
              Volver
            </button>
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
          </div>
        </form>
      </section>
    </main>
  );
}
