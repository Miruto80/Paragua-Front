import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBed,
  faMagnifyingGlass,
  faPlus,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import RoomCard from "../../components/common/RoomCard.jsx";
import RoomModal from "../../components/admin/RoomModal.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { useDeleteFetch } from "../../hooks/useDeleteFetch.jsx";
import { usePatchFetch } from "../../hooks/usePatchFetch.jsx";
import "../../assets/css/Admin.css";
import "../../assets/css/CheckInAction.css";

const statusLabels = {
  activa: "Activa",
  inactiva: "Inactiva",
  limpieza: "En limpieza",
  ocupada: "Ocupada",
  reservada: "Reservada",
};

const statusOptions = [
  { value: "activa", label: statusLabels.activa },
  { value: "inactiva", label: statusLabels.inactiva },
  { value: "limpieza", label: statusLabels.limpieza },
  { value: "ocupada", label: statusLabels.ocupada },
  { value: "reservada", label: statusLabels.reservada },
];

function RoomCardSkeleton() {
  return (
    <article className="room-grid-card room-grid-card--skeleton" aria-hidden="true">
      <div className="room-grid-card__media room-skeleton__media" />
      <div className="room-grid-card__body">
        <span className="room-skeleton room-skeleton--title" />
        <div className="room-skeleton__details">
          <span className="room-skeleton" />
          <span className="room-skeleton room-skeleton--wide" />
        </div>
      </div>
      <div className="room-grid-card__actions">
        <span className="room-skeleton__button" />
        <span className="room-skeleton__button room-skeleton--action" />
        <span className="room-skeleton__button room-skeleton--action" />
      </div>
    </article>
  );
}

export default function Rooms() {
  const { data: habitaciones, loading, error, refetch } = useGetFetch("/habitaciones");
  const {
    data: alquileres,
    loading: occupancyLoading,
    error: occupancyError,
  } = useGetFetch("/alquileres");
  const { remove, DeleteModal } = useDeleteFetch("/habitaciones");
  const { patch, loading: statusLoading } = usePatchFetch("/habitaciones");
  const {
    patch: patchFeatured,
    loading: featuredLoading,
  } = usePatchFetch("/habitaciones");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [statusRoom, setStatusRoom] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");

  const occupiedRoomIds = useMemo(
    () =>
      new Set(
        (Array.isArray(alquileres) ? alquileres : [])
          .filter((rental) => ["en_curso", "pendiente_checkout"].includes(rental.estado))
          .flatMap((rental) => rental.habitaciones || [])
          .map((room) => Number(room.habitacion_id)),
      ),
    [alquileres],
  );

  const roomStatusTotals = useMemo(() => {
    const totals = {};
    for (const room of Array.isArray(habitaciones) ? habitaciones : []) {
      totals[room.estatus] = (totals[room.estatus] || 0) + 1;
    }

    return Object.entries(statusLabels).map(([status, label]) => ({
      status,
      label,
      total: totals[status] || 0,
    }));
  }, [habitaciones]);

  const totalRooms = Array.isArray(habitaciones) ? habitaciones.length : 0;

  const filteredRooms = useMemo(() => {
    const list = Array.isArray(habitaciones) ? habitaciones : [];
    const q = search.trim().toLowerCase();

    return list.filter((room) => {
      if (statusFilter !== "all" && room.estatus !== statusFilter) {
        return false;
      }
      if (!q) return true;

      return [
        room.id,
        room.numero,
        room.piso,
        room.capacidad,
        room.precio_por_persona,
        room.estatus,
      ].some((field) => String(field ?? "").toLowerCase().includes(q));
    });
  }, [habitaciones, search, statusFilter]);

  const handleCreate = () => {
    setEditing(null);
    setShowModal(true);
  };

  const handleEdit = (id) => {
    const habitacion = habitaciones?.find((item) => String(item.id) === String(id));
    if (!habitacion) {
      window.alert("No se encontró la habitación.");
      return;
    }
    setEditing(habitacion);
    setShowModal(true);
  };

  const handleOpenStatusModal = (id) => {
    const room = habitaciones?.find((item) => String(item.id) === String(id));
    if (!room) {
      toast.error("No se encontró la habitación.");
      return;
    }
    setStatusRoom(room);
    setSelectedStatus(room.estatus);
  };

  const handleSaveStatus = async () => {
    if (!statusRoom || !selectedStatus || statusLoading) return;
    if (selectedStatus === statusRoom.estatus) {
      setStatusRoom(null);
      return;
    }

    try {
      await patch(`${statusRoom.id}/estado`, { estado: selectedStatus });
      setStatusRoom(null);
      toast.success("Estado de la habitación actualizado.");
      await refetch();
    } catch (statusError) {
      toast.error(
        statusError?.response?.data?.message ||
          "No se pudo cambiar el estado de la habitación.",
      );
    }
  };

  const handleToggleFeatured = async (id) => {
    const room = habitaciones?.find((item) => String(item.id) === String(id));
    if (!room) {
      toast.error("No se encontró la habitación.");
      return;
    }

    try {
      await patchFeatured(`${room.id}/destacada`, { destacada: !room.destacada });
      toast.success(
        room.destacada
          ? "Habitación quitada de destacadas."
          : "Habitación marcada como destacada.",
      );
      await refetch();
    } catch (featuredError) {
      toast.error(
        featuredError?.response?.data?.message ||
          "No se pudo actualizar la habitación destacada.",
      );
    }
  };

  const handleDelete = async (id) => {
    try {
      await remove(id);
      refetch();
    } catch (deleteError) {
      if (deleteError.message !== "Eliminación cancelada") {
        console.error("No se pudo eliminar la habitación:", deleteError);
      }
    }
  };

  const isLoading = loading || occupancyLoading;
  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "all";

  return (
    <div className="admin-page-container">
      <div className="admin-page-content">
        <section
          className="admin-page-header admin-page-header-with-action"
          aria-label="Encabezado de habitaciones"
        >
          <div className="admin-header-copy">
            <h1 className="admin-page-title">
              <FontAwesomeIcon
                icon={faBed}
                className="admin-page-title__icon"
                aria-hidden="true"
              />
              Habitaciones
            </h1>
            <p className="admin-header-description">
              Administrar habitaciones, disponibilidad y tarifas.
            </p>
          </div>
          <div className="admin-view-actions">
            <button
              type="button"
              className="check-in-action-button"
              onClick={handleCreate}
            >
              <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
              Registrar habitación
            </button>
          </div>
        </section>

        <section className="rooms-catalog-surface" aria-label="Listado de habitaciones">
          <div className="rooms-toolbar">
            <div className="rooms-toolbar__heading">
              <h2 className="rooms-toolbar__title">
                Listado de habitaciones
                <span
                  className="rooms-toolbar__count"
                  aria-label={`Mostrando ${filteredRooms.length} de ${totalRooms} habitaciones`}
                >
                  {filteredRooms.length}/{totalRooms}
                </span>
              </h2>
            </div>

            <div className="room-search-field">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="room-search-field__icon"
                aria-hidden="true"
              />
              <input
                type="search"
                className={`form-control form-control-sm room-search-field__input${
                  search ? " room-search-field__input--has-clear" : ""
                }`}
                placeholder="Buscar por número, piso o tarifa..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value.replace(/[^\p{L}\p{N} ]/gu, ""))
                }
                aria-label="Buscar habitación"
              />
              {search && (
                <button
                  type="button"
                  className="room-search-field__clear"
                  onClick={() => setSearch("")}
                  aria-label="Limpiar búsqueda"
                >
                  <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {!isLoading && !error && (
            <div
              className="room-filter-pills"
              role="group"
              aria-label="Filtrar habitaciones por estado"
            >
              <button
                type="button"
                className={`room-filter-pill${
                  statusFilter === "all" ? " is-active" : ""
                }`}
                onClick={() => setStatusFilter("all")}
              >
                <span>Todas</span>
                <strong>{totalRooms}</strong>
              </button>

              {roomStatusTotals.map(({ status, label, total }) => (
                <button
                  type="button"
                  key={status}
                  className={`room-filter-pill room-filter-pill--${status}${
                    statusFilter === status ? " is-active" : ""
                  }`}
                  onClick={() =>
                    setStatusFilter((current) => (current === status ? "all" : status))
                  }
                >
                  <span className="room-filter-pill__dot" aria-hidden="true" />
                  <span>{label}</span>
                  <strong>{total}</strong>
                </button>
              ))}
            </div>
          )}

          {occupancyError && (
            <div className="alert alert-warning mb-3" role="alert">
              No se pudo consultar la ocupación actual; se muestran los estados administrativos.
            </div>
          )}

          {isLoading && (
            <div className="rooms-cards-grid" role="status" aria-label="Cargando habitaciones">
              {["one", "two", "three", "four"].map((key) => (
                <RoomCardSkeleton key={key} />
              ))}
            </div>
          )}

          {!isLoading && error && (
            <div className="alert alert-danger mb-0" role="alert">
              No se pudieron cargar las habitaciones.
            </div>
          )}

          {!isLoading && !error && filteredRooms.length === 0 && (
            hasActiveFilters ? (
              <section className="room-empty-state" role="status">
                <span className="room-empty-state__icon" aria-hidden="true">
                  <FontAwesomeIcon icon={faMagnifyingGlass} />
                </span>
                <h3>No se encontraron habitaciones</h3>
                <p>Prueba limpiando el filtro de estado o la búsqueda.</p>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary mt-2"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                >
                  Restablecer filtros
                </button>
              </section>
            ) : (
              <p className="text-muted mb-0">No hay habitaciones registradas</p>
            )
          )}

          {!isLoading && !error && filteredRooms.length > 0 && (
            <div className="rooms-cards-grid">
              {filteredRooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  occupiedToday={occupiedRoomIds.has(Number(room.id))}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggleStatus={handleOpenStatusModal}
                  onToggleFeatured={handleToggleFeatured}
                  featuredLoading={featuredLoading}
                />
              ))}
            </div>
          )}
        </section>

        {showModal && (
          <RoomModal
            show={showModal}
            onClose={() => setShowModal(false)}
            onSaved={refetch}
            room={editing}
          />
        )}

        <DeleteModal
          title="Eliminar habitación"
          message="¿Estás seguro de que deseas eliminar esta habitación?"
        />

        {statusRoom &&
          createPortal(
            <>
              <div
                className="modal show d-block"
                role="dialog"
                aria-modal="true"
                aria-labelledby="room-status-modal-title"
              >
                <div className="modal-dialog modal-dialog-centered">
                  <div className="modal-content">
                    <div className="modal-header">
                      <h5 className="modal-title fw-bold" id="room-status-modal-title">
                        Cambiar estado · Habitación {statusRoom.numero}
                      </h5>
                      <button
                        type="button"
                        className="btn-close"
                        aria-label="Cerrar"
                        disabled={statusLoading}
                        onClick={() => setStatusRoom(null)}
                      />
                    </div>
                    <div className="modal-body">
                      <label htmlFor="room-status-select" className="form-label">
                        Estado
                      </label>
                      <select
                        id="room-status-select"
                        className="form-select"
                        value={selectedStatus}
                        onChange={(event) => setSelectedStatus(event.target.value)}
                        disabled={statusLoading}
                      >
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="modal-footer">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={statusLoading}
                        onClick={() => setStatusRoom(null)}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={statusLoading || selectedStatus === statusRoom.estatus}
                        onClick={handleSaveStatus}
                      >
                        {statusLoading ? "Guardando..." : "Guardar estado"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-backdrop show" />
            </>,
            document.body,
          )}
      </div>
    </div>
  );
}