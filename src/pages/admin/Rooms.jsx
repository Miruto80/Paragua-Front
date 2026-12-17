import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBed } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import RoomCard from "../../components/common/RoomCard.jsx";
import RoomModal from "../../components/admin/RoomModal.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { useDeleteFetch } from "../../hooks/useDeleteFetch.jsx";
import { usePatchFetch } from "../../hooks/usePatchFetch.jsx";
import "../../assets/css/Admin.css";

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

export default function Rooms() {
  const { data: habitaciones, loading, error, refetch } = useGetFetch("/habitaciones");
  const {
    data: alquileres,
    loading: occupancyLoading,
    error: occupancyError,
  } = useGetFetch("/alquileres");
  const { remove, DeleteModal } = useDeleteFetch("/habitaciones");
  const { patch, loading: statusLoading } = usePatchFetch("/habitaciones");

  const [search, setSearch] = useState("");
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

  const filteredRooms = useMemo(() => {
    const list = Array.isArray(habitaciones) ? habitaciones : [];
    const q = search.trim().toLowerCase();
    if (!q) return list;

    return list.filter((room) =>
      [room.id, room.numero, room.piso, room.capacidad, room.precio_por_persona, room.estatus]
        .some((field) => String(field ?? "").toLowerCase().includes(q)),
    );
  }, [habitaciones, search]);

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

  return (
    <div className="admin-page-container">
      <div className="admin-page-content">
        <section
          className="admin-page-header admin-page-header-with-action"
          aria-label="Encabezado de habitaciones"
        >
          <div className="admin-header-copy">
            <h1>Habitaciones</h1>
            <p className="admin-header-description">
              Administrar habitaciones, disponibilidad y tarifas.
            </p>
          </div>
          <div className="admin-view-actions">
            <button
              type="button"
              className="btn btn-primary admin-action-button"
              onClick={handleCreate}
            >
              + Registrar habitación
            </button>
            <FontAwesomeIcon
              icon={faBed}
              className="admin-page-icon"
              aria-hidden="true"
            />
          </div>
        </section>

        <div className="container-fluid px-3 admin-table-section">
          <div className="row g-3">
            <div className="col-12">
              <div className="card border-0 shadow-sm rounded-4">
                <div className="card-header bg-white border-0 px-3 px-md-4 pt-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <h2 className="h5 mb-0">Listado de habitaciones</h2>
                  <input
                    type="search"
                    className="form-control form-control-sm"
                    style={{ maxWidth: "260px" }}
                    placeholder="Buscar habitación..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Buscar habitación"
                  />
                </div>

                <div className="card-body px-3 px-md-4">
                  {occupancyError && (
                    <div className="alert alert-warning" role="alert">
                      No se pudo consultar la ocupación actual; se muestran los estados administrativos.
                    </div>
                  )}

                  {isLoading && <p className="text-muted mb-0">Cargando habitaciones...</p>}

                  {!isLoading && error && (
                    <div className="alert alert-danger mb-0" role="alert">
                      No se pudieron cargar las habitaciones.
                    </div>
                  )}

                  {!isLoading && !error && filteredRooms.length === 0 && (
                    <p className="text-muted mb-0">
                      {search.trim()
                        ? "No se encontraron habitaciones"
                        : "No hay habitaciones registradas"}
                    </p>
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
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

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