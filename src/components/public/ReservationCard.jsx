import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBed,
  faCalendarDays,
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faReceipt,
  faShieldHalved,
  faTrashCan,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

const statusMeta = {
  confirmada: { label: "Confirmada", icon: faCircleCheck },
  pendiente: { label: "Pendiente · Verificando", icon: faClock },
  en_curso: { label: "En curso", icon: faCircleCheck },
  finalizada: { label: "Finalizada", icon: faCircleCheck },
  cancelada: { label: "Cancelada", icon: faCircleExclamation },
  completada: { label: "Completada", icon: faCircleCheck },
};

function formatMoney(value) {
  return `€${Number(value || 0).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(dateString) {
  if (!dateString) return "";
  const [year, month, day] = String(dateString).split("-");
  return day && month && year ? `${day}/${month}/${year}` : dateString;
}

export default function ReservationCard({ reservation, onRequestCancel }) {
  const meta = statusMeta[reservation.estado] || statusMeta.pendiente;
  const rooms = Array.isArray(reservation.habitaciones) ? reservation.habitaciones : [];
  const payments = Array.isArray(reservation.pagos) ? reservation.pagos : [];
  const rejectedPayment = payments.find((p) => p.estado === "anulado") || null;
  const confirmedPaid = payments
    .filter((p) => p.estado === "confirmado")
    .reduce((sum, p) => sum + Number(p.monto || 0), 0);
  const pendingBalance = Math.max(0, Number(reservation.monto_total || 0) - confirmedPaid);
  const totalGuests = rooms.reduce((sum, h) => sum + Number(h.cantidad_personas || 0), 0);
  const canCancel = ["pendiente", "confirmada"].includes(reservation.estado);
  const lastPayment =
    [...payments].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    )[0] || null;
  const isVerifying = reservation.estado === "pendiente" && !rejectedPayment;

  return (
    <article className={`my-res-card is-${reservation.estado}`}>
      <div className="my-res-card__head">
        <div className="my-res-card__code-group">
          <span className="my-res-card__code">{reservation.codigo}</span>
          <span className="my-res-card__dates">
            <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />
            {formatDate(reservation.fecha_entrada)} → {formatDate(reservation.fecha_salida)}
            {" · "}
            {reservation.noches} {reservation.noches === 1 ? "noche" : "noches"}
          </span>
        </div>

        <span className={`my-res-badge is-${reservation.estado}`}>
          <FontAwesomeIcon icon={meta.icon} aria-hidden="true" />
          {meta.label}
        </span>
      </div>

      <div className="my-res-card__body">
        <div className="my-res-card__rooms">
          <div className="my-res-card__section-label">
            <FontAwesomeIcon icon={faBed} aria-hidden="true" />
            <span>
              {rooms.length} {rooms.length === 1 ? "habitación" : "habitaciones"}
            </span>
            <span className="my-res-card__guests">
              <FontAwesomeIcon icon={faUsers} aria-hidden="true" />
              {totalGuests} {totalGuests === 1 ? "persona" : "personas"}
            </span>
          </div>

          <ul className="my-res-rooms-list">
            {rooms.map((room) => (
              <li key={room.id}>
                <span>
                  Habitación {room.numero} ({room.cantidad_personas} pers.)
                </span>
                <strong>{formatMoney(room.subtotal)}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="my-res-card__summary">
          <div className="my-res-summary-row">
            <span>Total de la estadía</span>
            <strong>{formatMoney(reservation.monto_total)}</strong>
          </div>
          <div className="my-res-summary-row">
            <span>Abono requerido (20%)</span>
            <strong>{formatMoney(reservation.monto_abono_requerido)}</strong>
          </div>
          <div className="my-res-summary-row is-balance">
            <span>Saldo restante en hotel</span>
            <strong>{formatMoney(pendingBalance)}</strong>
          </div>
        </div>
      </div>

      {isVerifying && (
        <div className="my-res-verifying" role="status">
          <FontAwesomeIcon icon={faShieldHalved} aria-hidden="true" />
          <div>
            <strong>Estamos verificando tu comprobante</strong>
            <p>
              {lastPayment
                ? `Recepción está validando el pago Ref. ${lastPayment.referencia}. Tu cupo sigue apartado.`
                : "Estamos revisando tu solicitud para confirmar tu reserva."}
            </p>
          </div>
        </div>
      )}

      {rejectedPayment && (
        <div className="my-res-alert" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} aria-hidden="true" />
          <div>
            <strong>Comprobante rechazado (Ref. {rejectedPayment.referencia})</strong>
            <p>{rejectedPayment.motivo}</p>
          </div>
        </div>
      )}

      <footer className="my-res-card__footer">
        <div className="my-res-payment-note">
          <FontAwesomeIcon icon={faReceipt} aria-hidden="true" />
          {lastPayment ? (
            <span>
              Último pago: Ref. {lastPayment.referencia} ({lastPayment.estado})
            </span>
          ) : (
            <span>Sin comprobantes registrados</span>
          )}
        </div>

        <div className="my-res-actions">
          {canCancel && (
            <button
              type="button"
              className="my-res-btn is-danger"
              onClick={() => onRequestCancel(reservation)}
            >
              <FontAwesomeIcon icon={faTrashCan} aria-hidden="true" />
              Cancelar
            </button>
          )}
          {rejectedPayment && reservation.estado !== "cancelada" && (
            <Link to="/habitaciones" className="my-res-btn is-primary">
              Reenviar comprobante
            </Link>
          )}
        </div>
      </footer>
    </article>
  );
}