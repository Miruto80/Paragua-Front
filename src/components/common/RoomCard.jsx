import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate, faStar } from "@fortawesome/free-solid-svg-icons";
import { SERVER_URL } from "../../services/api.js";

const floorLabels = {
  0: "PB",
  1: "Piso 1",
};

const statusLabels = {
  activa: "Activa",
  inactiva: "Inactiva",
  limpieza: "En limpieza",
  ocupada: "Ocupada",
  reservada: "Reservada",
};

const statusClasses = {
  activa: "bg-success",
  inactiva: "bg-secondary",
  limpieza: "bg-warning text-dark",
  ocupada: "bg-danger",
  reservada: "bg-info text-dark",
};

export default function RoomCard({
  room,
  occupiedToday = false,
  onEdit,
  onDelete,
  onToggleStatus,
  onToggleFeatured,
  featuredLoading = false,
}) {
  const principalImage =
    room.imagenes?.find((image) => image.principal) || room.imagenes?.[0];
  const imageUrl = principalImage
    ? `${SERVER_URL}${principalImage.imagen}`
    : null;

  const statusLabel = statusLabels[room.estatus] || room.estatus;
  const badgeClass = statusClasses[room.estatus] || "bg-secondary";
  const floorLabel = floorLabels[Number(room.piso)] || "Sin definir";
  const unitPrice = Number(room.precio_por_persona);
  const capacity = Number(room.capacidad);
  const estimatedNight =
    Number.isFinite(unitPrice) && Number.isFinite(capacity)
      ? (unitPrice * capacity).toFixed(2)
      : null;

  return (
    <article className="room-grid-card">
      <div className="room-grid-card__media">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`Habitación ${room.numero}`}
            className="room-grid-card__img"
            loading="lazy"
          />
        ) : (
          <div className="room-grid-card__placeholder">Sin foto</div>
        )}

       

        <div className="room-grid-card__badges">
          {room.destacada && (
            <span
              className="badge bg-warning text-dark"
              title="Habitación destacada"
              aria-label="Habitación destacada"
            >
              <FontAwesomeIcon icon={faStar} aria-hidden="true" />
              {" "}
            </span>
          )}
          <span className={`badge ${badgeClass}`}>{statusLabel}</span>
          {occupiedToday && room.estatus !== "ocupada" && (
            <span className="badge bg-danger">Ocupada hoy</span>
          )}
        </div>
      </div>

      <div className="room-grid-card__body">
        <div className="room-grid-card__heading">
          <h3 className="room-grid-card__title">Habitación {room.numero}</h3>
          <span className="room-grid-card__floor-pill">{floorLabel}</span>
        </div>

        <dl className="room-grid-card__meta">
          <div>
            <dt>Capacidad</dt>
            <dd>{room.capacidad} personas</dd>
          </div>
          <div className="room-grid-card__meta--price">
            <dt>Tarifa / pers.</dt>
            <dd className="room-grid-card__price">
              ${Number.isFinite(unitPrice) ? unitPrice.toFixed(2) : "0.00"}
            </dd>
            {estimatedNight && (
              <small className="room-grid-card__subprice">
                Est. ${estimatedNight}/noche
              </small>
            )}
          </div>
        </dl>
      </div>

      <div className="room-grid-card__actions">
        <button
          type="button"
          className={`btn btn-sm ${
            room.destacada ? "btn-warning" : "btn-outline-warning"
          }`}
          title={room.destacada ? "Quitar de destacadas" : "Marcar como destacada"}
          aria-label={`${
            room.destacada ? "Quitar de destacadas" : "Marcar como destacada"
          } la habitación ${room.numero}`}
          disabled={featuredLoading}
          onClick={() => onToggleFeatured?.(room.id)}
        >
          <FontAwesomeIcon icon={faStar} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          title="Cambiar estado"
          aria-label={`Cambiar estado de la habitación ${room.numero}`}
          onClick={() => onToggleStatus?.(room.id)}
        >
          <FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn btn-sm btn-outline-primary flex-fill"
          onClick={() => onEdit?.(room.id)}
        >
          Editar
        </button>
        <button
          type="button"
          className="btn btn-sm btn-outline-danger flex-fill"
          onClick={() => onDelete?.(room.id)}
        >
          Eliminar
        </button>
      </div>
    </article>
  );
}