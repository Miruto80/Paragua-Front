import { useState } from "react";
import { createPortal } from "react-dom";
import { icon } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBan,
  faCheck,
  faClipboardList,
  faDoorOpen,
  faEye,
  faPlus,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { usePatchFetch } from "../../hooks/usePatchFetch.jsx";
import { SERVER_URL } from "../../services/api.js";
import ManualReservationModal from "../../components/admin/ManualReservationModal.jsx";
import "../../assets/css/Admin.css";
import "../../assets/css/CheckInAction.css";

const statusLabels = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  en_curso: "En curso",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
};

const statusClasses = {
  pendiente: "bg-warning text-dark",
  confirmada: "bg-success",
  en_curso: "bg-primary",
  finalizada: "bg-secondary",
  cancelada: "bg-danger",
};

const paymentStatusLabels = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  anulado: "Anulado",
};

const paymentStatusClasses = {
  pendiente: "bg-warning text-dark",
  confirmado: "bg-success",
  anulado: "bg-danger",
};

const actionIcons = {
  view: icon(faEye, { attributes: { "aria-hidden": "true" } }).html.join(""),
  confirm: icon(faCheck, { attributes: { "aria-hidden": "true" } }).html.join(""),
  reject: icon(faXmark, { attributes: { "aria-hidden": "true" } }).html.join(""),
  cancel: icon(faBan, { attributes: { "aria-hidden": "true" } }).html.join(""),
  checkIn: icon(faDoorOpen, { attributes: { "aria-hidden": "true" } }).html.join(""),
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function getErrorMessage(error) {
  return error?.response?.data?.message || "No se pudo completar la acción.";
}

function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatPaymentObservations(value) {
  if (!value) return "—";
  try {
    const observations = JSON.parse(value);
    if (observations && typeof observations === "object") {
      return Object.entries(observations)
        .map(([key, detail]) => `${key.replaceAll("_", " ")}: ${detail}`)
        .join(" · ");
    }
  } catch {
    return value;
  }
  return value;
}

export default function Reservations() {
  const navigate = useNavigate();
  const {
    data: reservas,
    loading,
    error,
    refetch: refetchReservas,
  } = useGetFetch("/reservas");
  const { patch, loading: mutationLoading } = usePatchFetch("/reservas");
  const [selectedReservationId, setSelectedReservationId] = useState(null);
  const [paymentToConfirm, setPaymentToConfirm] = useState(null);
  const [paymentToReject, setPaymentToReject] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState("");
  const [showManualReservationModal, setShowManualReservationModal] = useState(false);
  const reservasList = Array.isArray(reservas) ? reservas : [];
  const selectedReservation = reservasList.find(
    (reservation) => String(reservation.id) === String(selectedReservationId),
  );
  const rejectionPayment = paymentToReject
    ? reservasList
      .find((reservation) => String(reservation.id) === String(paymentToReject.reservationId))
      ?.pagos?.find((payment) => String(payment.id) === String(paymentToReject.paymentId))
    : null;
  const confirmationReservation = paymentToConfirm
    ? reservasList.find(
      (reservation) => String(reservation.id) === String(paymentToConfirm.reservationId),
    )
    : null;
  const confirmationPayment = confirmationReservation?.pagos?.find(
    (payment) => String(payment.id) === String(paymentToConfirm?.paymentId),
  );

  const handleView = (id) => setSelectedReservationId(id);
  const handlePassToRental = (id) => {
    navigate(`/admin/alquiler?reservaId=${encodeURIComponent(id)}`);
  };

  const handleConfirmPayment = (paymentId) => {
    if (mutationLoading) return;
    const reservation = reservasList.find(({ pagos = [] }) =>
      pagos.some((payment) => String(payment.id) === String(paymentId)),
    );
    const payment = reservation?.pagos?.find(
      (item) => String(item.id) === String(paymentId),
    );
    if (!reservation || !payment) return;
    setPaymentToConfirm({ reservationId: reservation.id, paymentId: payment.id });
  };

  const submitPaymentConfirmation = async () => {
    if (!paymentToConfirm || mutationLoading) return;
    try {
      const resultado = await patch(
        `${paymentToConfirm.reservationId}/pagos/${paymentToConfirm.paymentId}`,
        { estado: "confirmado" },
      );
      setPaymentToConfirm(null);
      if (resultado?.reserva?.estado === "confirmada") {
        toast.success("Pago confirmado y reserva confirmada.");
      } else {
        toast.info("Pago confirmado. La reserva sigue pendiente hasta alcanzar el abono requerido.");
      }
      await refetchReservas();
    } catch (actionError) {
      toast.error(getErrorMessage(actionError));
    }
  };

  const handleRejectPayment = (paymentId) => {
    const reservation = reservasList.find(({ pagos = [] }) =>
      pagos.some((payment) => String(payment.id) === String(paymentId)),
    );
    const payment = reservation?.pagos?.find(
      (item) => String(item.id) === String(paymentId),
    );
    if (!reservation || !payment) return;
    setPaymentToReject({ reservationId: reservation.id, paymentId: payment.id });
    setRejectionReason("");
    setRejectionError("");
  };

  const submitPaymentRejection = async (event) => {
    event.preventDefault();
    if (!paymentToReject || mutationLoading) return;
    const reason = rejectionReason.trim();
    if (!reason) {
      setRejectionError("El motivo de rechazo es obligatorio.");
      return;
    }

    try {
      await patch(
        `${paymentToReject.reservationId}/pagos/${paymentToReject.paymentId}`,
        { estado: "anulado", motivo: reason },
      );
      setPaymentToReject(null);
      toast.success("Pago denegado. La reserva continúa pendiente.");
      await refetchReservas();
    } catch (actionError) {
      setRejectionError(getErrorMessage(actionError));
    }
  };

  const handleCancelReservation = async (id) => {
    if (
      mutationLoading ||
      !window.confirm("¿Cancelar esta reserva? La habitación quedará disponible.")
    ) {
      return;
    }

    try {
      await patch(`${id}/cancelar`, {});
      toast.success("Reserva cancelada.");
      await refetchReservas();
    } catch (actionError) {
      toast.error(getErrorMessage(actionError));
    }
  };

  const columns = [
    { title: "ID", data: "id" },
    {
      title: "Cliente",
      data: null,
      render: (_value, type, reservation) => {
        const client = reservation.cliente;
        const name = client
          ? `${client.nombres ?? ""} ${client.apellidos ?? ""}`.trim()
          : "";
        const label = name || `Cliente #${reservation.cliente_id}`;
        return type === "display" ? escapeHtml(label) : label;
      },
    },
    {
      title: "Habitación",
      data: null,
      render: (_value, type, reservation) => {
        const room = reservation.habitacion?.numero;
        const label = room ? `N.º ${room}` : `#${reservation.habitacion_id}`;
        return type === "display" ? escapeHtml(label) : label;
      },
    },
    {
      title: "Entrada",
      data: "fecha_entrada",
      render: (value, type) => (type === "display" ? formatDate(value) : value),
    },
    {
      title: "Salida",
      data: "fecha_salida",
      render: (value, type) => (type === "display" ? formatDate(value) : value),
    },
    {
      title: "Personas",
      data: "cantidad_personas",
      render: (count) => `${count} ${Number(count) === 1 ? "persona" : "personas"}`,
    },
    {
      title: "Noches",
      data: "noches",
      render: (nights) => `${nights} ${Number(nights) === 1 ? "noche" : "noches"}`,
    },
    {
      title: "Monto total",
      data: "monto_total",
      render: (amount) => `€${Number(amount).toFixed(2)}`,
    },
    {
      title: "Modalidad",
      data: "modalidad",
      render: (value, type) => {
        const label = value === "online" ? "En línea" : "Presencial";
        return type === "display" ? escapeHtml(label) : value;
      },
    },
    {
      title: "Estado",
      data: "estado",
      render: (status, type) => {
        const label = statusLabels[status] || status;
        if (type !== "display") return label;
        return `<span class="badge ${statusClasses[status] || "bg-secondary"}">${escapeHtml(label)}</span>`;
      },
    },
    {
      title: "Pago",
      data: null,
      render: (_value, type, reservation) => {
        const payments = reservation.pagos || [];
        const label = payments.length
          ? payments.map(({ estado }) => paymentStatusLabels[estado] || estado).join(", ")
          : "Sin pago";
        if (type !== "display") return label;
        return payments.length
          ? payments.map(({ estado }) => (
            `<span class="badge ${paymentStatusClasses[estado] || "bg-secondary"} me-1">${escapeHtml(paymentStatusLabels[estado] || estado)}</span>`
          )).join("")
          : "—";
      },
    },
    {
      title: "Acciones",
      data: null,
      orderable: false,
      searchable: false,
      render: (_value, type, reservation) => {
        if (type !== "display") return "";
        const pendingPayments = (reservation.pagos || [])
          .filter(({ estado }) => estado === "pendiente");
        const isEligibleForAction = ["pendiente", "confirmada"].includes(reservation.estado) &&
          !reservation.alquiler;
        return `
          <div class="d-flex flex-wrap gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary px-2 btn-ver-producto" data-id="${escapeHtml(reservation.id)}" title="Ver detalles" aria-label="Ver detalles de la reserva ${escapeHtml(reservation.id)}">${actionIcons.view}</button>
            ${isEligibleForAction ? `<button type="button" class="btn btn-sm btn-outline-primary px-2 btn-pasar-alquiler" data-id="${escapeHtml(reservation.id)}" title="Pasar a alquiler" aria-label="Pasar reserva ${escapeHtml(reservation.id)} a alquiler">${actionIcons.checkIn}</button>` : ""}
            ${pendingPayments.map((payment) => `
              <button type="button" class="btn btn-sm btn-outline-success px-2 btn-confirmar" data-id="${escapeHtml(payment.id)}" title="Confirmar pago" aria-label="Confirmar pago ${escapeHtml(payment.id)}">${actionIcons.confirm}</button>
              <button type="button" class="btn btn-sm btn-outline-danger px-2 btn-rechazar" data-id="${escapeHtml(payment.id)}" title="Denegar pago" aria-label="Denegar pago ${escapeHtml(payment.id)}">${actionIcons.reject}</button>
            `).join("")}
            ${isEligibleForAction ? `<button type="button" class="btn btn-sm btn-outline-secondary px-2 btn-cancelar-reserva" data-id="${escapeHtml(reservation.id)}" title="Cancelar reserva" aria-label="Cancelar reserva ${escapeHtml(reservation.id)}">${actionIcons.cancel}</button>` : ""}
          </div>
        `;
      },
    },
  ];

  return (
    <div className="admin-page-container">
      <div className="admin-page-content">
        <section
          className="admin-page-header admin-page-header-with-action"
          aria-label="Encabezado de reservas"
        >
          <div className="admin-header-copy">
            <h1 className="admin-page-title">
              <FontAwesomeIcon
                icon={faClipboardList}
                className="admin-page-title__icon"
                aria-hidden="true"
              />
              Reservas
            </h1>
            <p className="admin-header-description">
              Consultar y gestionar las reservas de los huéspedes.
            </p>
          </div>
          <div className="admin-view-actions">
            <button
              type="button"
              className="check-in-action-button"
              onClick={() => setShowManualReservationModal(true)}
            >
              <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
              Nueva reserva presencial
            </button>
          </div>
        </section>

        <div className="container-fluid px-3 admin-table-section">
          <div className="row g-3">
            <div className="col-12">
              <div className="card border-0 shadow-sm rounded-4">
                <div className="card-header bg-white border-0 px-3 px-md-4 pt-3">
                  <h2 className="h5 mb-0">Listado de reservas</h2>
                </div>
                <div className="card-body px-3 px-md-4">
                  <div className="table-responsive">
                    <ReusableDataTable
                      data={reservasList}
                      columns={columns}
                      loading={loading}
                      error={error}
                      onView={handleView}
                      onConfirm={handleConfirmPayment}
                      onReject={handleRejectPayment}
                      onCancel={handleCancelReservation}
                      onRentCheckIn={handlePassToRental}
                      options={{
                        columnDefs: [
                          { targets: 0, className: "text-center" },
                          { targets: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], className: "text-start" },
                        ],
                        language: {
                          search: "Buscar:",
                          lengthMenu: "Mostrar _MENU_ registros",
                          info: "Mostrando _START_ a _END_ de _TOTAL_ registros",
                          zeroRecords: "No se encontraron reservas",
                          emptyTable: "No hay reservas registradas",
                          paginate: {
                            previous: "Anterior",
                            next: "Siguiente",
                          },
                        },
                      }}
                      className="table table-striped table-hover mb-0 custom-table"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      {(selectedReservation || paymentToConfirm || paymentToReject) && createPortal(
        <>
      {selectedReservation && (
        <div
          className="modal show d-block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reservation-details-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedReservationId(null);
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold" id="reservation-details-title">
                  Detalles de la reserva #{selectedReservation.id}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  onClick={() => setSelectedReservationId(null)}
                />
              </div>
              <div className="modal-body">
                <h6 className="fw-bold">Cliente</h6>
                <div className="row g-2 mb-4">
                  <div className="col-md-6">
                    <span className="text-muted">Nombre: </span>
                    {`${selectedReservation.cliente?.nombres || ""} ${selectedReservation.cliente?.apellidos || ""}`.trim() || "—"}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Cédula: </span>
                    {selectedReservation.cliente?.cedula || "—"}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Teléfono: </span>
                    {selectedReservation.cliente?.telefono || "—"}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Correo: </span>
                    {selectedReservation.cliente?.email || "—"}
                  </div>
                </div>

                <h6 className="fw-bold">Estadía</h6>
                <div className="row g-2 mb-4">
                  <div className="col-md-6">
                    <span className="text-muted">Habitación: </span>
                    {selectedReservation.habitacion?.numero
                      ? `N.º ${selectedReservation.habitacion.numero}`
                      : `#${selectedReservation.habitacion_id}`}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Estado: </span>
                    {statusLabels[selectedReservation.estado] || selectedReservation.estado}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Entrada: </span>
                    {formatDate(selectedReservation.fecha_entrada)}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Salida: </span>
                    {formatDate(selectedReservation.fecha_salida)}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Personas: </span>
                    {selectedReservation.cantidad_personas}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Noches: </span>
                    {selectedReservation.noches}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Total: </span>
                    €{Number(selectedReservation.monto_total).toFixed(2)}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Abono requerido: </span>
                    €{Number(selectedReservation.monto_abono_requerido).toFixed(2)}
                  </div>
                  <div className="col-md-6">
                    <span className="text-muted">Modalidad: </span>
                    {selectedReservation.modalidad === "online" ? "En línea" : "Presencial"}
                  </div>
                  {selectedReservation.fecha_limite_pago && (
                    <div className="col-md-6">
                      <span className="text-muted">Fecha límite de pago: </span>
                      {formatDate(selectedReservation.fecha_limite_pago)}
                    </div>
                  )}
                </div>

                <h6 className="fw-bold">Pagos</h6>
                {selectedReservation.pagos?.length ? (
                  <div className="d-flex flex-column gap-3">
                    {selectedReservation.pagos.map((payment) => (
                      <div className="border rounded p-3" key={payment.id}>
                        <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
                          <strong>Pago #{payment.id}</strong>
                          <span className={`badge ${paymentStatusClasses[payment.estado] || "bg-secondary"}`}>
                            {paymentStatusLabels[payment.estado] || payment.estado}
                          </span>
                        </div>
                        <div className="row g-2">
                          <div className="col-md-6">
                            <span className="text-muted">Monto: </span>
                            {Number(payment.monto).toFixed(2)} {payment.moneda}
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
                            <span className="text-muted">Tasa de cambio: </span>
                            {payment.tasa_cambio || "—"}
                          </div>
                          <div className="col-12">
                            <span className="text-muted">Observaciones: </span>
                            {formatPaymentObservations(payment.observaciones)}
                          </div>
                          {payment.comprobante && (
                            <div className="col-12">
                              <a
                                href={`${SERVER_URL}${payment.comprobante}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Ver comprobante
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted mb-0">Esta reserva no tiene pagos registrados.</p>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedReservationId(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {paymentToConfirm && (
        <div
          className="modal show d-block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-payment-title"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold" id="confirm-payment-title">
                  Confirmar pago #{paymentToConfirm.paymentId}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  disabled={mutationLoading}
                  onClick={() => setPaymentToConfirm(null)}
                />
              </div>
              <div className="modal-body">
                {confirmationPayment && confirmationReservation ? (
                  <>
                    <p className="mb-3">
                      Reserva #{confirmationReservation.id}
                      {confirmationReservation.habitacion?.numero
                        ? ` · Habitación ${confirmationReservation.habitacion.numero}`
                        : ""}
                    </p>
                    <div className="row g-2 mb-3">
                      <div className="col-6 text-muted">Monto del pago</div>
                      <div className="col-6 text-end fw-semibold">
                        {Number(confirmationPayment.monto).toFixed(2)} {confirmationPayment.moneda}
                      </div>
                      <div className="col-6 text-muted">Método</div>
                      <div className="col-6 text-end">
                        {confirmationPayment.metodo_pago || "—"}
                      </div>
                      <div className="col-6 text-muted">Referencia</div>
                      <div className="col-6 text-end">
                        {confirmationPayment.referencia || "—"}
                      </div>
                      <div className="col-6 text-muted">Abono requerido</div>
                      <div className="col-6 text-end fw-semibold">
                        €{Number(confirmationReservation.monto_abono_requerido).toFixed(2)}
                      </div>
                    </div>
                    {confirmationPayment.comprobante && (
                      <a
                        href={`${SERVER_URL}${confirmationPayment.comprobante}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Revisar comprobante
                      </a>
                    )}
                    <p className="small text-muted mt-3 mb-0">
                      Al confirmar, se sumará al abono de la reserva. La reserva quedará confirmada al alcanzar el monto requerido.
                    </p>
                  </>
                ) : (
                  <p className="alert alert-warning mb-0">
                    No se encontró el pago pendiente. Actualiza la lista antes de continuar.
                  </p>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={mutationLoading}
                  onClick={() => setPaymentToConfirm(null)}
                >
                  Volver
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={mutationLoading || !confirmationPayment}
                  onClick={submitPaymentConfirmation}
                >
                  {mutationLoading ? "Guardando..." : "Confirmar pago"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {paymentToReject && (
        <div
          className="modal show d-block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-payment-title"
        >
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={submitPaymentRejection}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold" id="reject-payment-title">
                  Denegar pago #{paymentToReject.paymentId}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  disabled={mutationLoading}
                  onClick={() => setPaymentToReject(null)}
                />
              </div>
              <div className="modal-body">
                {rejectionPayment && (
                  <p>
                    Reserva #{paymentToReject.reservationId} · {Number(rejectionPayment.monto).toFixed(2)} {rejectionPayment.moneda}
                  </p>
                )}
                <label htmlFor="payment-rejection-reason" className="form-label">
                  Motivo del rechazo <span className="text-danger">*</span>
                </label>
                <textarea
                  id="payment-rejection-reason"
                  className={`form-control ${rejectionError ? "is-invalid" : ""}`}
                  rows="3"
                  maxLength="500"
                  value={rejectionReason}
                  onChange={(event) => {
                    setRejectionReason(event.target.value);
                    setRejectionError("");
                  }}
                  required
                />
                {rejectionError && <div className="invalid-feedback">{rejectionError}</div>}
                <small className="text-muted">{rejectionReason.length}/500</small>
                <p className="small text-muted mt-2 mb-0">
                  Denegar el pago no cancela la reserva ni libera la habitación.
                </p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={mutationLoading}
                  onClick={() => setPaymentToReject(null)}
                >
                  Volver
                </button>
                <button type="submit" className="btn btn-danger" disabled={mutationLoading}>
                  {mutationLoading ? "Guardando..." : "Denegar pago"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {(selectedReservation || paymentToConfirm || paymentToReject) && (
        <div className="modal-backdrop show" />
      )}
        </>,
        document.body,
      )}
      {showManualReservationModal && (
        <ManualReservationModal
          onClose={() => setShowManualReservationModal(false)}
        />
      )}
      </div>
    </div>
  );
}
