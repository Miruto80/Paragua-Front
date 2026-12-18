import { useState } from "react";
import { createPortal } from "react-dom";
import { icon } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faDoorOpen,
  faEye,
  faHouse,
  faKey,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import CheckInAction from "../../components/admin/CheckInAction.jsx";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { usePatchFetch } from "../../hooks/usePatchFetch.jsx";
import "../../assets/css/Admin.css";

const statusLabels = {
  en_curso: "En curso",
  pendiente_checkout: "Salida pendiente",
  finalizada: "Finalizado",
  cancelada: "Cancelado",
};

const statusClasses = {
  en_curso: "bg-primary",
  pendiente_checkout: "bg-warning text-dark",
  finalizada: "bg-secondary",
  cancelada: "bg-danger",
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

const actionIcons = {
  details: icon(faEye, { attributes: { "aria-hidden": "true" } }).html.join(""),
  checkOut: icon(faDoorOpen, { attributes: { "aria-hidden": "true" } }).html.join(""),
  returnKey: icon(faCheck, { attributes: { "aria-hidden": "true" } }).html.join(""),
  lostKey: icon(faTriangleExclamation, { attributes: { "aria-hidden": "true" } }).html.join(""),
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

function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function Rent() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialReservationId = new URLSearchParams(location.search).get("reservaId");
  const {
    data: alquileres,
    loading,
    error,
    refetch: refetchAlquileres,
  } = useGetFetch("/alquileres");
  const { patch, loading: mutationLoading } = usePatchFetch("/alquileres");
  const [checkOutRentalId, setCheckOutRentalId] = useState(null);
  const [returnedKeys, setReturnedKeys] = useState([]);
  const [keyAction, setKeyAction] = useState(null);
  const [selectedRentalId, setSelectedRentalId] = useState(null);
  const rentalsList = Array.isArray(alquileres) ? alquileres : [];
  const checkOutRental = rentalsList.find(
    (rental) => String(rental.id) === String(checkOutRentalId),
  );
  const selectedRental = rentalsList.find(
    (rental) => String(rental.id) === String(selectedRentalId),
  );

  const handleOpenCheckOut = (rentalId) => {
    const rental = rentalsList.find((item) => String(item.id) === String(rentalId));
    if (!rental || !["en_curso", "pendiente_checkout"].includes(rental.estado)) return;
    setCheckOutRentalId(rental.id);
    setReturnedKeys([]);
  };

  const handleCheckInModalClose = () => {
    if (!initialReservationId) return;
    const searchParams = new URLSearchParams(location.search);
    searchParams.delete("reservaId");
    const query = searchParams.toString();
    navigate(
      { pathname: location.pathname, search: query ? `?${query}` : "" },
      { replace: true },
    );
  };

  const toggleKeyReturnedAtCheckOut = (keyId) => {
    setReturnedKeys((current) => (
      current.some((id) => String(id) === String(keyId))
        ? current.filter((id) => String(id) !== String(keyId))
        : [...current, keyId]
    ));
  };

  const submitCheckOut = async () => {
    if (!checkOutRental || mutationLoading) return;
    try {
      await patch(`${checkOutRental.id}/estado`, {
        estado: "finalizada",
        llaves_devueltas: returnedKeys.map(Number),
      });
      setCheckOutRentalId(null);
      setReturnedKeys([]);
      toast.success("Alquiler finalizado y estado de llaves actualizado.");
      await refetchAlquileres();
    } catch (actionError) {
      toast.error(actionError?.response?.data?.message || "No se pudo finalizar el alquiler.");
    }
  };

  const handleOpenKeyAction = (rentalId, keyId, estado) => {
    const rental = rentalsList.find((item) => String(item.id) === String(rentalId));
    const room = rental?.habitaciones?.find((item) => String(item.id) === String(keyId));
    if (
      !rental ||
      rental.estado !== "finalizada" ||
      !room ||
      room.estado_llave !== "pendiente_devolucion"
    ) {
      return;
    }
    setKeyAction({
      rentalId: rental.id,
      keyId: room.id,
      roomNumber: room.habitacion?.numero,
      estado,
    });
  };

  const submitKeyAction = async () => {
    if (!keyAction || mutationLoading) return;
    try {
      await patch(`${keyAction.rentalId}/llaves/${keyAction.keyId}`, {
        estado: keyAction.estado,
      });
      setKeyAction(null);
      toast.success(
        keyAction.estado === "devuelta"
          ? "Devolución de llave registrada."
          : "Llave registrada como extraviada.",
      );
      await refetchAlquileres();
    } catch (actionError) {
      toast.error(actionError?.response?.data?.message || "No se pudo actualizar la llave.");
    }
  };

  const columns = [
    { title: "ID", data: "id" },
    {
      title: "Cliente",
      data: null,
      render: (_value, type, rental) => {
        const client = rental.cliente;
        const name = client
          ? `${client.nombres ?? ""} ${client.apellidos ?? ""}`.trim()
          : "";
        const label = name || `Cliente #${rental.cliente_id}`;
        return type === "display" ? escapeHtml(label) : label;
      },
    },
    {
      title: "Habitaciones",
      data: null,
      render: (_value, type, rental) => {
        const numbers = (rental.habitaciones || [])
          .map(({ habitacion }) => habitacion?.numero)
          .filter(Boolean);
        const label = numbers.join(", ") || "—";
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
      title: "Monto total",
      data: "monto_total",
      render: (amount) => `$${Number(amount).toFixed(2)}`,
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
      title: "Acciones",
      data: null,
      orderable: false,
      searchable: false,
      render: (_value, type, rental) => {
        if (type !== "display") return "";
        const viewButton = `<button type="button" class="btn btn-sm btn-outline-secondary px-2 btn-ver-producto" data-id="${escapeHtml(rental.id)}" title="Ver detalles" aria-label="Ver detalles del alquiler ${escapeHtml(rental.id)}">${actionIcons.details}</button>`;
        if (["en_curso", "pendiente_checkout"].includes(rental.estado)) {
          return `<div class="d-flex gap-1">${viewButton}<button type="button" class="btn btn-sm btn-outline-primary px-2 btn-checkout-alquiler" data-id="${escapeHtml(rental.id)}" title="Registrar checkout" aria-label="Registrar checkout del alquiler ${escapeHtml(rental.id)}">${actionIcons.checkOut}</button></div>`;
        }

        if (rental.estado !== "finalizada") return `<div class="d-flex gap-1">${viewButton}</div>`;
        const pendingKeys = (rental.habitaciones || [])
          .filter((room) => room.estado_llave === "pendiente_devolucion");
        return `<div class="d-flex flex-wrap gap-1">${viewButton}${pendingKeys.map((room) => {
          const roomNumber = room.habitacion?.numero || room.habitacion_id;
          return `
            <span class="d-inline-flex gap-1 me-2 mb-1">
              <button type="button" class="btn btn-sm btn-outline-success px-2 btn-devolver-llave" data-alquiler-id="${escapeHtml(rental.id)}" data-habitacion-alquiler-id="${escapeHtml(room.id)}" title="Registrar devolución, habitación ${escapeHtml(roomNumber)}" aria-label="Registrar devolución de llave de habitación ${escapeHtml(roomNumber)}">${actionIcons.returnKey}</button>
              <button type="button" class="btn btn-sm btn-outline-danger px-2 btn-extraviar-llave" data-alquiler-id="${escapeHtml(rental.id)}" data-habitacion-alquiler-id="${escapeHtml(room.id)}" title="Marcar extraviada, habitación ${escapeHtml(roomNumber)}" aria-label="Marcar llave de habitación ${escapeHtml(roomNumber)} como extraviada">${actionIcons.lostKey}</button>
            </span>
          `;
        }).join("")}</div>`;
      },
    },
  ];

  return (
    <div className="admin-page-container">
      <div className="admin-page-content">
        <section
          className="admin-page-header admin-page-header-with-action"
          aria-label="Encabezado de alquileres"
        >
          <div className="admin-header-copy">
            <h1 className="admin-page-title">
              <FontAwesomeIcon
                icon={faHouse}
                className="admin-page-title__icon"
                aria-hidden="true"
              />
              Alquileres
            </h1>
            <p className="admin-header-description">
              Gestionar estadías, salidas y devolución de llaves.
            </p>
          </div>
          <div className="admin-view-actions">
            <CheckInAction
              onSaved={refetchAlquileres}
              initialReservationId={initialReservationId}
              onClose={handleCheckInModalClose}
            />
          </div>
        </section>

        <div className="container-fluid px-3 admin-table-section">
          <div className="row g-3">
            <div className="col-12">
              <div className="card border-0 shadow-sm rounded-4">
                <div className="card-header bg-white border-0 px-3 px-md-4 pt-3">
                  <h2 className="h5 mb-0">Listado de alquileres</h2>
                </div>
                <div className="card-body px-3 px-md-4">
                  <div className="table-responsive">
                    <ReusableDataTable
                      data={rentalsList}
                      columns={columns}
                      loading={loading}
                      error={error}
                      onView={setSelectedRentalId}
                      onCheckOut={handleOpenCheckOut}
                      onKeyReturn={(rentalId, keyId) => handleOpenKeyAction(rentalId, keyId, "devuelta")}
                      onKeyLost={(rentalId, keyId) => handleOpenKeyAction(rentalId, keyId, "extraviada")}
                      options={{
                        columnDefs: [
                          { targets: 0, className: "text-center" },
                          { targets: [1, 2, 3, 4, 5, 6], className: "text-start" },
                          { targets: 7, className: "text-center" },
                        ],
                        language: {
                          search: "Buscar:",
                          lengthMenu: "Mostrar _MENU_ registros",
                          info: "Mostrando _START_ a _END_ de _TOTAL_ registros",
                          zeroRecords: "No se encontraron alquileres",
                          emptyTable: "No hay alquileres registrados",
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

      {(selectedRental || checkOutRental || keyAction) && createPortal(
        <>
          {selectedRental && (
            <div
              className="modal show d-block"
              role="dialog"
              aria-modal="true"
              aria-labelledby="rental-details-title"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setSelectedRentalId(null);
              }}
            >
              <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold" id="rental-details-title">
                      Detalles del alquiler #{selectedRental.id}
                    </h5>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Cerrar"
                      onClick={() => setSelectedRentalId(null)}
                    />
                  </div>
                  <div className="modal-body">
                    <h6 className="fw-bold">Huésped</h6>
                    <div className="row g-2 mb-4">
                      <div className="col-md-6">
                        <span className="text-muted">Nombre: </span>
                        {`${selectedRental.cliente?.nombres || ""} ${selectedRental.cliente?.apellidos || ""}`.trim() || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Cédula: </span>
                        {selectedRental.cliente?.cedula || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Teléfono: </span>
                        {selectedRental.cliente?.telefono || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Correo: </span>
                        {selectedRental.cliente?.email || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Atendido por: </span>
                        {selectedRental.usuario
                          ? `${selectedRental.usuario.nombres} ${selectedRental.usuario.apellidos}`.trim()
                          : "Sin asignar"}
                      </div>
                    </div>

                    <h6 className="fw-bold">Estadía y origen</h6>
                    <div className="row g-2 mb-4">
                      <div className="col-md-6">
                        <span className="text-muted">Entrada: </span>
                        {formatDate(selectedRental.fecha_entrada)}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Salida: </span>
                        {formatDate(selectedRental.fecha_salida)}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Noches: </span>
                        {selectedRental.noches}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Estado: </span>
                        {statusLabels[selectedRental.estado] || selectedRental.estado}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Total: </span>
                        ${Number(selectedRental.monto_total).toFixed(2)}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Origen: </span>
                        {selectedRental.reserva
                          ? `Reserva #${selectedRental.reserva.id}`
                          : "Check-in directo, sin reserva"}
                      </div>
                      {selectedRental.reserva && (
                        <div className="col-md-6">
                          <span className="text-muted">Estado de la reserva: </span>
                          {selectedRental.reserva.estado || "—"}
                        </div>
                      )}
                    </div>

                    <h6 className="fw-bold">Habitaciones y llaves</h6>
                    {selectedRental.habitaciones?.length ? (
                      <div className="d-flex flex-column gap-2 mb-4">
                        {selectedRental.habitaciones.map((room) => (
                          <div className="border rounded p-3" key={room.id}>
                            <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
                              <strong>Habitación {room.habitacion?.numero || room.habitacion_id}</strong>
                              <span className={`badge ${keyStatusClasses[room.estado_llave] || "bg-secondary"}`}>
                                {keyStatusLabels[room.estado_llave] || room.estado_llave || "Sin estado"}
                              </span>
                            </div>
                            <div className="row g-2">
                              <div className="col-md-6">
                                <span className="text-muted">Personas: </span>
                                {room.cantidad_personas}
                              </div>
                              <div className="col-md-6">
                                <span className="text-muted">Capacidad: </span>
                                {room.habitacion?.capacidad || "—"}
                              </div>
                              <div className="col-md-6">
                                <span className="text-muted">Precio por persona: </span>
                                ${Number(room.precio_por_persona).toFixed(2)}
                              </div>
                              <div className="col-md-6">
                                <span className="text-muted">Total habitación: </span>
                                ${Number(room.monto_total).toFixed(2)}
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
                      <p className="text-muted mb-4">No hay habitaciones asociadas.</p>
                    )}

                    <h6 className="fw-bold">Datos adicionales</h6>
                    <div className="row g-2 mb-4">
                      <div className="col-md-6">
                        <span className="text-muted">Nacionalidad: </span>
                        {selectedRental.nacionalidad || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Edad: </span>
                        {selectedRental.edad ?? "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Estado civil: </span>
                        {selectedRental.estado_civil || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Ocupación: </span>
                        {selectedRental.ocupacion || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Procedencia: </span>
                        {selectedRental.procedencia || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Vehículo: </span>
                        {selectedRental.vehiculo_numero || "—"}
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Mascota: </span>
                        {selectedRental.con_mascota ? "Sí" : "No"}
                      </div>
                      <div className="col-12">
                        <span className="text-muted">Dirección: </span>
                        {selectedRental.direccion || "—"}
                      </div>
                      <div className="col-12">
                        <span className="text-muted">Observaciones: </span>
                        {selectedRental.observaciones || "—"}
                      </div>
                    </div>

                    <h6 className="fw-bold">Pagos</h6>
                    {selectedRental.pagos?.length ? (
                      <div className="d-flex flex-column gap-2">
                        {selectedRental.pagos.map((payment) => (
                          <div className="border rounded p-3" key={payment.id}>
                            <div className="d-flex justify-content-between gap-2 mb-2">
                              <strong>Pago #{payment.id}</strong>
                              <span className="badge bg-success">
                                {payment.estado || "—"}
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
                                <span className="text-muted">Fecha: </span>
                                {formatDateTime(payment.fecha)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted mb-0">No hay pagos registrados.</p>
                    )}
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setSelectedRentalId(null)}
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {checkOutRental && (
            <div
              className="modal show d-block"
              role="dialog"
              aria-modal="true"
              aria-labelledby="rental-checkout-title"
            >
              <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold" id="rental-checkout-title">
                      Finalizar alquiler #{checkOutRental.id}
                    </h5>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Cerrar"
                      disabled={mutationLoading}
                      onClick={() => setCheckOutRentalId(null)}
                    />
                  </div>
                  <div className="modal-body">
                    <p>
                      Huésped:{" "}
                      <strong>
                        {`${checkOutRental.cliente?.nombres || ""} ${checkOutRental.cliente?.apellidos || ""}`.trim() || "—"}
                      </strong>
                    </p>
                    <p className="mb-2">
                      Marca las llaves que ya fueron entregadas. Las demás quedarán pendientes de devolución.
                    </p>
                    <div className="list-group">
                      {(checkOutRental.habitaciones || []).map((room) => (
                        <label
                          className="list-group-item d-flex align-items-center gap-2"
                          htmlFor={`checkout-key-${room.id}`}
                          key={room.id}
                        >
                          <input
                            id={`checkout-key-${room.id}`}
                            className="form-check-input m-0"
                            type="checkbox"
                            checked={returnedKeys.some((id) => String(id) === String(room.id))}
                            onChange={() => toggleKeyReturnedAtCheckOut(room.id)}
                            disabled={mutationLoading}
                          />
                          <FontAwesomeIcon icon={faKey} className="text-primary" aria-hidden="true" />
                          <span>
                            Habitación {room.habitacion?.numero || room.habitacion_id}
                            <small className="d-block text-muted">
                              {returnedKeys.some((id) => String(id) === String(room.id))
                                ? "Se registrará como devuelta"
                                : "Quedará pendiente de devolución"}
                            </small>
                          </span>
                        </label>
                      ))}
                      {!checkOutRental.habitaciones?.length && (
                        <p className="text-muted mb-0">No hay llaves asociadas a este alquiler.</p>
                      )}
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={mutationLoading}
                      onClick={() => setCheckOutRentalId(null)}
                    >
                      Volver
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={mutationLoading}
                      onClick={submitCheckOut}
                    >
                      {mutationLoading ? "Guardando..." : "Finalizar alquiler"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {keyAction && (
            <div
              className="modal show d-block"
              role="dialog"
              aria-modal="true"
              aria-labelledby="key-action-title"
            >
              <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold" id="key-action-title">
                      {keyAction.estado === "devuelta" ? "Registrar devolución" : "Marcar llave extraviada"}
                    </h5>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Cerrar"
                      disabled={mutationLoading}
                      onClick={() => setKeyAction(null)}
                    />
                  </div>
                  <div className="modal-body">
                    <p className="mb-0">
                      Habitación <strong>{keyAction.roomNumber || "—"}</strong>
                      {keyAction.estado === "devuelta"
                        ? ". Se guardarán la fecha de devolución y el usuario que recibe la llave."
                        : ". Confirma que la llave no pudo ser recuperada."}
                    </p>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={mutationLoading}
                      onClick={() => setKeyAction(null)}
                    >
                      Volver
                    </button>
                    <button
                      type="button"
                      className={`btn ${keyAction.estado === "devuelta" ? "btn-success" : "btn-danger"}`}
                      disabled={mutationLoading}
                      onClick={submitKeyAction}
                    >
                      {mutationLoading
                        ? "Guardando..."
                        : keyAction.estado === "devuelta"
                          ? "Confirmar devolución"
                          : "Confirmar extravío"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="modal-backdrop show" />
        </>,
        document.body,
      )}
      </div>
    </div>
  );
}
