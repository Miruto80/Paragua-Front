import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { icon } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faDoorOpen,
  faEye,
  faHouse,
  faKey,
  faMagnifyingGlass,
  faTriangleExclamation,
  faXmark,
  faCalendarPlus,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import Renewal from "../../components/admin/Renewal.jsx";
import { useLocation, useNavigate } from "react-router-dom";
import CheckInAction from "../../components/admin/CheckInAction.jsx";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { usePatchFetch } from "../../hooks/usePatchFetch.jsx";
import "../../assets/css/Admin.css";
import "../../assets/css/Rent.css";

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
  renew: icon(faCalendarPlus, { attributes: { "aria-hidden": "true" } }).html.join(""),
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

function formatShortDate(value) {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(year, month - 1, day)))
    .replaceAll(".", "");
}

function formatStayRange(start, end) {
  if (!start || !end) return `${formatShortDate(start)} – ${formatShortDate(end)}`;
  const startYear = String(start).slice(0, 4);
  const endYear = String(end).slice(0, 4);
  if (startYear !== endYear) {
    return `${formatShortDate(start)} ${startYear} – ${formatShortDate(end)} ${endYear}`;
  }
  return `${formatShortDate(start)} – ${formatShortDate(end)} ${endYear}`;
}

function getNights(rental) {
  if (rental.noches !== null && rental.noches !== undefined && rental.noches !== "") {
    return Number(rental.noches);
  }
  if (!rental.fecha_entrada || !rental.fecha_salida) return null;
  const start = Date.parse(`${rental.fecha_entrada.slice(0, 10)}T00:00:00Z`);
  const end = Date.parse(`${rental.fecha_salida.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(start) && Number.isFinite(end)
    ? Math.max(0, Math.round((end - start) / 86400000))
    : null;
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
  const tableRef = useRef(null);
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
  const [statusFilter, setStatusFilter] = useState("todos");
  const [search, setSearch] = useState("");
  const [pageLength, setPageLength] = useState(10);
  const rentalsList = Array.isArray(alquileres) ? alquileres : [];
  const searchTerm = search.trim().toLocaleLowerCase("es");
  const filteredRentals = rentalsList.filter((rental) => {
    if (statusFilter !== "todos" && rental.estado !== statusFilter) return false;
    if (!searchTerm) return true;

    const clientName = `${rental.cliente?.nombres || ""} ${rental.cliente?.apellidos || ""}`;
    const roomNumbers = (rental.habitaciones || [])
      .map(({ habitacion, habitacion_id }) => habitacion?.numero || habitacion_id)
      .join(" ");
    const searchableValues = [
      rental.id,
      clientName,
      roomNumbers,
      rental.fecha_entrada,
      rental.fecha_salida,
      rental.monto_total,
      statusLabels[rental.estado] || rental.estado,
    ];
    return searchableValues.some((value) =>
      String(value ?? "").toLocaleLowerCase("es").includes(searchTerm),
    );
  });
  const hasActiveFilters = Boolean(searchTerm) || statusFilter !== "todos";
  const resetFilters = () => {
    setSearch("");
    setStatusFilter("todos");
  };

  useEffect(() => {
    const table = tableRef.current?.dt?.();
    if (table) table.page.len(pageLength).draw();
  }, [pageLength]);

  useEffect(() => {
    const table = tableRef.current?.dt?.();
    if (table) table.page("first").draw("page");
  }, [search, statusFilter, alquileres]);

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

const [renewalRentalId, setRenewalRentalId] = useState(null);

const renewalRental = rentalsList.find(
  (rental) => String(rental.id) === String(renewalRentalId),
);

const handleOpenRenewal = (rentalId) => {
  const rental = rentalsList.find((item) => String(item.id) === String(rentalId));
  if (!rental || !["en_curso", "pendiente_checkout"].includes(rental.estado)) return;
  setRenewalRentalId(rental.id);
};

const handleConfirmRenewal = async (payload) => {
  await patch(`${payload.alquiler_id}/renovar`, payload);
  toast.success("Estadía renovada correctamente.");
  setRenewalRentalId(null);
  await refetchAlquileres();
};

  const columns = [
    {
      title: "Cliente",
      data: null,
      render: (_value, type, rental) => {
        const client = rental.cliente;
        const name = client
          ? `${client.nombres ?? ""} ${client.apellidos ?? ""}`.trim()
          : "";
        const label = name || `Cliente #${rental.cliente_id}`;
        if (type !== "display") return label;
        return `<div class="rent-client">${escapeHtml(label)}<span>Alquiler #${escapeHtml(rental.id)}</span></div>`;
      },
    },
    {
      title: "Habitaciones",
      data: null,
      render: (_value, type, rental) => {
        const numbers = (rental.habitaciones || [])
          .map(({ habitacion, habitacion_id }) => habitacion?.numero || habitacion_id)
          .filter((number) => number !== null && number !== undefined && number !== "");
        const label = numbers.map((number) => `Hab. ${number}`).join(", ") || "—";
        if (type !== "display") return label;
        return `<div class="rent-room-list">${numbers.length
          ? numbers.map((number) => `<span class="rent-room">${escapeHtml(`Hab. ${number}`)}</span>`).join("")
          : "—"}</div>`;
      },
    },
    {
      title: "Estadía",
      data: null,
      render: (_value, type, rental) => {
        const nights = getNights(rental);
        const duration = nights === null
          ? "Duración no disponible"
          : `${nights} ${nights === 1 ? "noche" : "noches"}`;
        const label = `${rental.fecha_entrada || ""} ${rental.fecha_salida || ""}`;
        if (type !== "display") return label;
        return `<div class="rent-stay"><span>${escapeHtml(formatStayRange(rental.fecha_entrada, rental.fecha_salida))}</span><small>${escapeHtml(duration)}</small></div>`;
      },
    },
    {
      title: "Monto total",
      data: "monto_total",
      render: (amount, type) => {
        const label = `€${Number(amount).toFixed(2)}`;
        return type === "display"
          ? `<span class="rent-total">${escapeHtml(label)}</span>`
          : Number(amount) || 0;
      },
    },
    {
      title: "Estado",
      data: "estado",
      render: (status, type) => {
        const label = statusLabels[status] || status;
        if (type !== "display") return label;
        return `<span class="badge rounded-pill rent-status ${statusClasses[status] || "bg-secondary"}">${escapeHtml(label || "Sin estado")}</span>`;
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
          const renewButton = `<button type="button" class="btn btn-sm btn-outline-info px-2 btn-renovar-alquiler" data-id="${escapeHtml(rental.id)}" title="Renovar estadía" aria-label="Renovar estadía del alquiler ${escapeHtml(rental.id)}">${actionIcons.renew}</button>`;
          return `<div class="d-flex gap-1">${viewButton}${renewButton}<button type="button" class="btn btn-sm btn-outline-primary px-2 btn-checkout-alquiler" data-id="${escapeHtml(rental.id)}" title="Registrar checkout" aria-label="Registrar checkout del alquiler ${escapeHtml(rental.id)}">${actionIcons.checkOut}</button></div>`;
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
              <div className="card border-0 shadow-sm rounded-4 rent-card">
                <div className="card-body px-3 px-md-4">
                  <div className="rent-toolbar">
                    <div className="rent-toolbar__main">
                      <div className="rent-toolbar__heading">
                        <h2>Listado de alquileres</h2>
                        <span className="rent-toolbar__count" aria-label={`${filteredRentals.length} registros`}>
                          {filteredRentals.length}
                        </span>
                      </div>
                      <div className="rent-filters" role="group" aria-label="Filtrar alquileres por estado">
                        {[
                          { key: "todos", label: "Todos", count: rentalsList.length },
                          ...Object.entries(statusLabels).map(([key, label]) => ({
                            key,
                            label,
                            count: rentalsList.filter(({ estado }) => estado === key).length,
                          })),
                        ].map(({ key, label, count }) => (
                          <button
                            className={`rent-filter${statusFilter === key ? " is-active" : ""}`}
                            type="button"
                            key={key}
                            aria-pressed={statusFilter === key}
                            onClick={() => setStatusFilter(key)}
                          >
                            {label}<span>{count}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="rent-toolbar__controls">
                      <div className="rent-search">
                        <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" />
                        <label className="visually-hidden" htmlFor="rent-search">
                          Buscar alquileres
                        </label>
                        <input
                          id="rent-search"
                          type="search"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Buscar por cliente, habitación o estado..."
                        />
                        {search && (
                          <button
                            type="button"
                            className="rent-search__clear"
                            onClick={() => setSearch("")}
                            aria-label="Limpiar búsqueda"
                            title="Limpiar búsqueda"
                          >
                            <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <label className="visually-hidden" htmlFor="rent-page-length">
                        Filas por página
                      </label>
                      <select
                        id="rent-page-length"
                        className="rent-page-length"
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
                  <div className="rent-table-wrap">
                    {!loading && !error && filteredRentals.length === 0 && hasActiveFilters ? (
                      <section className="rent-empty-state" role="status">
                        <span className="rent-empty-state__icon" aria-hidden="true">
                          <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </span>
                        <h3>No se encontraron alquileres</h3>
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
                        data={filteredRentals}
                        columns={columns}
                        loading={loading}
                        error={error}
                        loadingSkeleton
                        tableRef={tableRef}
                        onView={setSelectedRentalId}
                        onCheckOut={handleOpenCheckOut}
                        onRenew={handleOpenRenewal}
                        onKeyReturn={(rentalId, keyId) => handleOpenKeyAction(rentalId, keyId, "devuelta")}
                        onKeyLost={(rentalId, keyId) => handleOpenKeyAction(rentalId, keyId, "extraviada")}
                        options={{
                          columnDefs: [
                            { targets: [1, 3, 4, 5], className: "text-center" },
                            { targets: 2, className: "rent-stay-column text-center" },
                          ],
                          pageLength,
                          lengthChange: false,
                          searching: false,
                          autoWidth: false,
                          layout: {
                            topStart: null,
                            topEnd: null,
                            bottomStart: "info",
                            bottomEnd: "paging",
                          },
                          language: {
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
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      {(selectedRental || checkOutRental || keyAction || renewalRental) && createPortal(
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
                        €{Number(selectedRental.monto_total).toFixed(2)}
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
                                €{Number(room.precio_por_persona).toFixed(2)}
                              </div>
                              <div className="col-md-6">
                                <span className="text-muted">Total habitación: </span>
                                €{Number(room.monto_total).toFixed(2)}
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
          {renewalRental && (
            <Renewal
              isOpen={Boolean(renewalRental)}
              rental={renewalRental}
              onClose={() => setRenewalRentalId(null)}
              onConfirm={handleConfirmRenewal}
            />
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
