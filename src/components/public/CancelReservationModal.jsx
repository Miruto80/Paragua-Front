function formatDate(dateString) {
  if (!dateString) return "";
  const [year, month, day] = String(dateString).split("-");
  return day && month && year ? `${day}/${month}/${year}` : dateString;
}

export default function CancelReservationModal({ reservation, onClose, onConfirm }) {
  if (!reservation) return null;

  return (
    <div
      className="my-res-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-reservation-title"
    >
      <div className="my-res-modal">
        <h2 id="cancel-reservation-title">
          ¿Cancelar la reserva {reservation.codigo}?
        </h2>
        <p>
          Se liberarán las habitaciones seleccionadas para las fechas{" "}
          {formatDate(reservation.fecha_entrada)} al {formatDate(reservation.fecha_salida)}.
        </p>
        <div className="my-res-modal__actions">
          <button type="button" className="my-res-btn" onClick={onClose}>
            Volver
          </button>
          <button
            type="button"
            className="my-res-btn is-danger-solid"
            onClick={onConfirm}
          >
            Sí, cancelar
          </button>
        </div>
      </div>
    </div>
  );
}