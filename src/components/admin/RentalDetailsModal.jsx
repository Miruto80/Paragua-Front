
import React from "react";
import { createPortal } from "react-dom";

const statusLabels = {
  en_curso: "En curso",
  pendiente_checkout: "Salida pendiente",
  finalizada: "Finalizado",
  cancelada: "Cancelado",
};

const keyStatusLabels = {
  con_huesped: "Con huésped",
  pendiente_devolucion: "Pendiente de devolución",
  devuelta: "Devuelta",
  extraviada: "Extraviada",
};

const keyStatusClasses = {
  con_huesped: "bg-primary",
  pendiente_devolucion: "bg-warning text-dark",
  devuelta: "bg-success",
  extraviada: "bg-danger",
};

function formatDate(value) {
  if (!value) return "—";

  const [year, month, day] = String(value)
    .slice(0, 10)
    .split("-")
    .map(Number);

  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("es", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export default function RentalDetailsModal({
  show,
  rental,
  onClose,
}) {
  if (!show || !rental) return null;

  return createPortal(
    <>
      {/* FONDO OSCURECIDO */}
      <div
        className="modal-backdrop fade show"
        style={{ zIndex: 1050 }}
        onClick={onClose}
      />

      {/* MODAL */}
      <div
        className="modal fade show d-block"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rental-details-title"
        tabIndex="-1"
        style={{
          zIndex: 1055,
          overflowY: "auto",
        }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
          <div className="modal-content">

            {/* HEADER */}
            <div className="modal-header">
              <h5
                className="modal-title fw-bold"
                id="rental-details-title"
              >
                Detalles del alquiler #{rental.id}
              </h5>

              <button
                type="button"
                className="btn-close"
                aria-label="Cerrar"
                onClick={onClose}
              />
            </div>

            {/* BODY */}
            <div className="modal-body">

              {/* HUÉSPED */}
              <h6 className="fw-bold">Huésped</h6>

              <div className="row g-2 mb-4">
                <div className="col-md-6">
                  <span className="text-muted">Nombre: </span>
                  {`${rental.cliente?.nombres || ""} ${rental.cliente?.apellidos || ""}`.trim() || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Cédula: </span>
                  {rental.cliente?.cedula || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Teléfono: </span>
                  {rental.cliente?.telefono || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Correo: </span>
                  {rental.cliente?.email || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Atendido por: </span>
                  {rental.usuario
                    ? `${rental.usuario.nombres} ${rental.usuario.apellidos}`.trim()
                    : "Sin asignar"}
                </div>
              </div>

              {/* ESTADÍA Y ORIGEN */}
              <h6 className="fw-bold">Estadía y origen</h6>

              <div className="row g-2 mb-4">
                <div className="col-md-6">
                  <span className="text-muted">Entrada: </span>
                  {formatDate(rental.fecha_entrada)}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Salida: </span>
                  {formatDate(rental.fecha_salida)}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Noches: </span>
                  {rental.noches ?? "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Estado: </span>
                  {statusLabels[rental.estado] || rental.estado || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Total: </span>
                  €{Number(rental.monto_total || 0).toFixed(2)}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Origen: </span>
                  {rental.reserva
                    ? `Reserva #${rental.reserva.id}`
                    : "Check-in directo, sin reserva"}
                </div>

                {rental.reserva && (
                  <div className="col-md-6">
                    <span className="text-muted">Estado de la reserva: </span>
                    {rental.reserva.estado || "—"}
                  </div>
                )}
              </div>

              {/* HABITACIONES Y LLAVES */}
              <h6 className="fw-bold">Habitaciones y llaves</h6>

              {rental.habitaciones?.length ? (
                <div className="d-flex flex-column gap-2 mb-4">
                  {rental.habitaciones.map((room) => (
                    <div
                      className="border rounded p-3"
                      key={room.id}
                    >
                      <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
                        <strong>
                          Habitación {room.habitacion?.numero || room.habitacion_id}
                        </strong>

                        <span
                          className={`badge ${keyStatusClasses[room.estado_llave] || "bg-secondary"}`}
                        >
                          {keyStatusLabels[room.estado_llave] || room.estado_llave || "Sin estado"}
                        </span>
                      </div>

                      <div className="row g-2">
                        <div className="col-md-6">
                          <span className="text-muted">Personas: </span>
                          {room.cantidad_personas ?? "—"}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Capacidad: </span>
                          {room.habitacion?.capacidad || "—"}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Precio por persona: </span>
                          €{Number(room.precio_por_persona || 0).toFixed(2)}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Total habitación: </span>
                          €{Number(room.monto_total || 0).toFixed(2)}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Salida real: </span>
                          {formatDateTime(room.fecha_salida_real)}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Devolución de llave: </span>
                          {formatDateTime(room.fecha_devolucion_llave)}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Recibida por: </span>
                          {room.usuario_recibe_llave
                            ? `${room.usuario_recibe_llave.nombres} ${room.usuario_recibe_llave.apellidos}`.trim()
                            : "—"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted mb-4">
                  No hay habitaciones asociadas.
                </p>
              )}

              {/* DATOS ADICIONALES */}
              <h6 className="fw-bold">Datos adicionales</h6>

              <div className="row g-2 mb-4">
                <div className="col-md-6">
                  <span className="text-muted">Nacionalidad: </span>
                  {rental.nacionalidad || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Edad: </span>
                  {rental.edad ?? "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Estado civil: </span>
                  {rental.estado_civil || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Ocupación: </span>
                  {rental.ocupacion || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Procedencia: </span>
                  {rental.procedencia || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Vehículo: </span>
                  {rental.vehiculo_numero || "—"}
                </div>

                <div className="col-md-6">
                  <span className="text-muted">Mascota: </span>
                  {rental.con_mascota ? "Sí" : "No"}
                </div>

                <div className="col-12">
                  <span className="text-muted">Dirección: </span>
                  {rental.direccion || "—"}
                </div>

                <div className="col-12">
                  <span className="text-muted">Observaciones: </span>
                  {rental.observaciones || "—"}
                </div>
              </div>

              {/* PAGOS */}
              <h6 className="fw-bold">Pagos</h6>

              {rental.pagos?.length ? (
                <div className="d-flex flex-column gap-2">
                  {rental.pagos.map((payment) => (
                    <div
                      className="border rounded p-3"
                      key={payment.id}
                    >
                      <div className="d-flex justify-content-between gap-2 mb-2">
                        <strong>Pago #{payment.id}</strong>

                        <span className="badge bg-success">
                          {payment.estado || "—"}
                        </span>
                      </div>

                      <div className="row g-2">
                        <div className="col-md-6">
                          <span className="text-muted">Monto: </span>
                          {Number(payment.monto || 0).toFixed(2)} {payment.moneda || "—"}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Método: </span>
                          {payment.metodo_pago || "—"}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Referencia: </span>
                          {payment.referencia || "—"}
                        </div>

                        <div className="col-md-6">
                          <span className="text-muted">Fecha: </span>
                          {formatDateTime(payment.fecha)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted mb-0">
                  No hay pagos registrados.
                </p>
              )}

            </div>

            {/* FOOTER */}
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cerrar
              </button>
            </div>

          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
