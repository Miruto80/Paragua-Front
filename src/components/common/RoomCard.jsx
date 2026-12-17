import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate } from "@fortawesome/free-solid-svg-icons";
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
}) {
  const principalImage =
    room.imagenes?.find((image) => image.principal) || room.imagenes?.[0];
  const imageUrl = principalImage
    ? `${SERVER_URL}${principalImage.imagen}`
    : null;

  const statusLabel = statusLabels[room.estatus] || room.estatus;
  const badgeClass = statusClasses[room.estatus] || "bg-secondary";
  const floorLabel = floorLabels[Number(room.piso)] || "Sin definir";

  return (
    <article className="room-grid-card">
      {/* 1. Imagen grande arriba */}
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
      </div>

      {/* 2. Información ordenada al medio */}
      <div className="room-grid-card__body">
        <div className="room-grid-card__top">
          <span className="room-grid-card__id">#{room.id}</span>
          <div className="d-flex flex-wrap gap-1 justify-content-end">
            <span className={`badge ${badgeClass}`}>{statusLabel}</span>
            {occupiedToday && room.estatus !== "ocupada" && (
              <span className="badge bg-danger">Ocupada hoy</span>
            )}
          </div>
        </div>

        <h3 className="room-grid-card__title">Habitación {room.numero}</h3>

        <dl className="room-grid-card__meta">
          <div>
            <dt>Piso</dt>
            <dd>{floorLabel}</dd>
          </div>
          <div>
            <dt>Capacidad</dt>
            <dd>{room.capacidad} personas</dd>
          </div>
          <div className="room-grid-card__meta--full">
            <dt>Precio por persona</dt>
            <dd className="room-grid-card__price">
              ${Number(room.precio_por_persona).toFixed(2)}
            </dd>
          </div>
        </dl>
      </div>

      {/* 3. Botones siempre al final */}
      <div className="room-grid-card__actions">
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