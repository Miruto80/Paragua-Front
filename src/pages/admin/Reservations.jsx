import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { icon } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBan,
  faCheck,
  faClipboardList,
  faDoorOpen,
  faEllipsis,
  faEye,
  faMagnifyingGlass,
  faPlus,
  faUser,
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
import "../../assets/css/Reservations.css";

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
  menu: icon(faEllipsis, { attributes: { "aria-hidden": "true" } }).html.join(""),
  user: icon(faUser, { attributes: { "aria-hidden": "true" } }).html.join(""),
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

function formatShortDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(year, month - 1, day)))
    .replaceAll(".", "");
}

function getPaymentSummary(reservation) {
  const confirmedAmount = (reservation.pagos || [])
    .filter(({ estado }) => estado === "confirmado")
    .reduce((sum, payment) => sum + (Number(payment.monto) || 0), 0);
  const total = Number(reservation.monto_total) || 0;

  if (confirmedAmount > 0 && (total <= 0 || confirmedAmount >= total)) {
    return { label: "Pagado", className: "bg-success" };
  }
  if (confirmedAmount > 0) {
    return { label: "Parcial", className: "bg-info text-dark" };
  }
  return { label: "Pendiente", className: "bg-warning text-dark" };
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
  const tableRef = useRef(null);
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
  const [statusFilter, setStatusFilter] = useState("todas");
  const [search, setSearch] = useState("");
  const [pageLength, setPageLength] = useState(10);
  const reservasList = Array.isArray(reservas) ? reservas : [];
  const statusFilterOptions = [
    { key: "todas", label: "Todas", status: null },
    ...Object.entries(statusLabels).map(([status, label]) => ({
      key: status,
      label,
      status,
    })),
  ];
  const searchTerm = search.trim().toLocaleLowerCase("es");
  const filteredReservations = reservasList.filter((reservation) => {
    if (statusFilter !== "todas" && reservation.estado !== statusFilter) return false;
    if (!searchTerm) return true;

    const clientName = `${reservation.cliente?.nombres || ""} ${reservation.cliente?.apellidos || ""}`;
    const paymentStatus = getPaymentSummary(reservation).label;
    const searchableValues = [
      reservation.id,
      clientName,
      reservation.habitacion?.numero,
      reservation.fecha_entrada,
      reservation.fecha_salida,
      reservation.cantidad_personas,
      reservation.monto_total,
      statusLabels[reservation.estado] || reservation.estado,
      paymentStatus,
    ];
    return searchableValues.some((value) =>
      String(value ?? "").toLocaleLowerCase("es").includes(searchTerm),
    );
  });
  const hasActiveFilters = Boolean(searchTerm) || statusFilter !== "todas";
  const resetFilters = () => {
    setSearch("");
    setStatusFilter("todas");
  };

  useEffect(() => {
    const table = tableRef.current?.dt?.();
    if (table) table.page.len(pageLength).draw();
  }, [pageLength]);

  useEffect(() => {
    const table = tableRef.current?.dt?.();
    if (table) table.page("first").draw("page");
  }, [search, statusFilter, reservas]);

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
    {
      title: "Cliente",
      data: null,
      render: (_value, type, reservation) => {
        const client = reservation.cliente;
        const name = client
          ? `${client.nombres ?? ""} ${client.apellidos ?? ""}`.trim()
          : "";
        const label = name || `Cliente #${reservation.cliente_id}`;
        if (type !== "display") return label;
        return `<div class="reservation-client">${escapeHtml(label)}<span>Reserva #${escapeHtml(reservation.id)}</span></div>`;
      },
    },
    {
      title: "Estadía",
      data: null,
      render: (_value, type, reservation) => {
        const label = `${reservation.fecha_entrada || ""} ${reservation.fecha_salida || ""}`;
        if (type !== "display") return label;
        return `<div class="reservation-stay">${escapeHtml(formatShortDate(reservation.fecha_entrada))}<span aria-hidden="true">→</span>${escapeHtml(formatShortDate(reservation.fecha_salida))}<small>${escapeHtml(reservation.noches)} ${Number(reservation.noches) === 1 ? "noche" : "noches"}</small></div>`;
      },
    },
    {
      title: "Habitación",
      data: null,
      render: (_value, type, reservation) => {
        const room = reservation.habitacion?.numero;
        const label = room ? String(room) : `#${reservation.habitacion_id}`;
        return type === "display"
          ? `<span class="reservation-room">${escapeHtml(label)}</span>`
          : label;
      },
    },
    {
      title: "Huéspedes",
      data: "cantidad_personas",
      render: (count, type) => {
        const label = `${count} ${Number(count) === 1 ? "huésped" : "huéspedes"}`;
        return type === "display"
          ? `<span class="reservation-guests">${actionIcons.user}${escapeHtml(count)}</span>`
          : label;
      },
    },
    {
      title: "Monto total",
      data: "monto_total",
      render: (amount, type) => {
        const label = `€${Number(amount).toFixed(2)}`;
        return type === "display"
          ? `<span class="reservation-total">${escapeHtml(label)}</span>`
          : Number(amount) || 0;
      },
    },
    {
      title: "Estado",
      data: "estado",
      render: (status, type) => {
        const label = statusLabels[status] || status;
        if (type !== "display") return label;
        return `<span class="badge reservation-status ${statusClasses[status] || "bg-secondary"}">${escapeHtml(label)}</span>`;
      },
    },
    {
      title: "Pago",
      data: null,
      render: (_value, type, reservation) => {
        const payment = getPaymentSummary(reservation);
        if (type !== "display") return payment.label;
        return `<span class="badge reservation-payment ${payment.className}">${escapeHtml(payment.label)}</span>`;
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
        const hasMenuActions = pendingPayments.length > 0 || isEligibleForAction;
        return `
          <div class="reservation-actions">
            ${isEligibleForAction ? `<button type="button" class="reservation-checkin btn-pasar-alquiler" data-id="${escapeHtml(reservation.id)}">${actionIcons.checkIn}<span>Check-in</span></button>` : ""}
            <button type="button" class="reservation-view btn-ver-producto" data-id="${escapeHtml(reservation.id)}" title="Ver detalles" aria-label="Ver detalles de la reserva ${escapeHtml(reservation.id)}">${actionIcons.view}</button>
            ${hasMenuActions ? `
              <details class="reservation-actions-menu">
                <summary aria-label="Más acciones para la reserva ${escapeHtml(reservation.id)}">${actionIcons.menu}</summary>
                <div class="reservation-actions-menu__items">
                  ${pendingPayments.map((payment) => `
                    <button type="button" class="btn-confirmar" data-id="${escapeHtml(payment.id)}">${actionIcons.confirm} Confirmar pago</button>
                    <button type="button" class="btn-rechazar" data-id="${escapeHtml(payment.id)}">${actionIcons.reject} Denegar pago</button>
                  `).join("")}
                  ${isEligibleForAction ? `<button type="button" class="reservation-cancel btn-cancelar-reserva" data-id="${escapeHtml(reservation.id)}">${actionIcons.cancel} Cancelar reserva</button>` : ""}
                </div>
              </details>` : ""}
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
              <div className="card border-0 shadow-sm rounded-4 reservations-card">
                <div className="card-body px-3 px-md-4">
                  <div className="reservations-toolbar">
                    <div className="reservations-toolbar__left">
                      <div className="reservations-toolbar__heading">
                        <h2>Listado de reservas</h2>
                        <span className="reservations-toolbar__count">
                          {filteredReservations.length} 
                        </span>
                      </div>
                      <div className="reservations-filters" role="group" aria-label="Filtrar reservas por estado">
                        {statusFilterOptions.map(({ key, label, status }) => {
                          const count = status
                            ? reservasList.filter((reservation) => reservation.estado === status).length
                            : reservasList.length;
                          return (
                            <button
                              className={`reservations-filter${statusFilter === key ? " is-active" : ""}`}
                              type="button"
                              key={key}
                              aria-pressed={statusFilter === key}
                              onClick={() => setStatusFilter(key)}
                            >
                              {label}<span>{count}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="reservations-toolbar__right">
                      <div className="reservations-search">
                        <FontAwesomeIcon
                          icon={faMagnifyingGlass}
                          className="reservations-search__icon"
                          aria-hidden="true"
                        />
                        <label className="visually-hidden" htmlFor="reservations-search">
                          Buscar reservas
                        </label>
                        <input
                          id="reservations-search"
                          type="search"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Buscar por cliente, habitación, fecha o estado..."
                          aria-label="Buscar reservas"
                        />
                        {search && (
                          <button
                            type="button"
                            className="reservations-search__clear"
                            onClick={() => setSearch("")}
                            aria-label="Limpiar búsqueda"
                            title="Limpiar búsqueda"
                          >
                            <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <label className="visually-hidden" htmlFor="reservations-page-length">
                        Filas por página
                      </label>
                      <select
                        id="reservations-page-length"
                        className="reservations-select reservations-select--page"
                        value={pageLength}
                        onChange={(event) => setPageLength(Number(event.target.value))}
                        aria-label="Filas por página"
                      >
                        <option value={10}>10 / pág.</option>
                        <option value={25}>25 / pág.</option>
                        <option value={50}>50 / pág.</option>
                      </select>
                    </div>
                  </div>
                  <div className="reservations-table-wrap reservations-table-wrap--compact">
                    {!loading && !error && filteredReservations.length === 0 && hasActiveFilters ? (
                      <section className="reservations-empty-state" role="status">
                        <span className="reservations-empty-state__icon" aria-hidden="true">
                          <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </span>
                        <h3>No se encontraron reservas</h3>
                        <p>Prueba limpiando el filtro de estado o la búsqueda.</p>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary mt-2"
                          onClick={resetFilters}
                        >
                          Restablecer filtros
                        </button>
                      </section>
                    ) : (
                      <ReusableDataTable
                        data={filteredReservations}
                        columns={columns}
                        loading={loading}
                        error={error}
                        loadingSkeleton
                        tableRef={tableRef}
                        onView={handleView}
                        onConfirm={handleConfirmPayment}
                        onReject={handleRejectPayment}
                        onCancel={handleCancelReservation}
                        onRentCheckIn={handlePassToRental}
                        options={{
                          columnDefs: [
                            { targets: 1, className: "reservation-stay-column" },
                            { targets: 4, className: "reservation-total-column" },
                          ],
                          pageLength,
                          lengthChange: false,
                          searching: false,
                          autoWidth: true,
                          layout: {
                            topStart: null,
                            topEnd: null,
                            bottomStart: "info",
                            bottomEnd: "paging",
                          },
                          language: {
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
                    )}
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
          onSaved={async () => {
            toast.success("Reserva presencial registrada.");
            await refetchReservas();
          }}
        />
      )}
      </div>
    </div>
  );
}