import { useState } from "react";
import { createPortal } from "react-dom";
import { icon } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate, faBed } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import RoomModal from "../../components/admin/RoomModal.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { useDeleteFetch } from "../../hooks/useDeleteFetch.jsx";
import { usePatchFetch } from "../../hooks/usePatchFetch.jsx";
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

const statusOptions = [
  { value: "activa", label: statusLabels.activa },
  { value: "inactiva", label: statusLabels.inactiva },
  { value: "limpieza", label: statusLabels.limpieza },
  { value: "ocupada", label: statusLabels.ocupada },
  { value: "reservada", label: statusLabels.reservada },
];

const changeStatusIcon = icon(faArrowsRotate, {
  attributes: { "aria-hidden": "true" },
}).html.join("");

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

export default function Rooms() {
  const { data: habitaciones, loading, error, refetch } = useGetFetch("/habitaciones");
  const {
    data: alquileres,
    loading: occupancyLoading,
    error: occupancyError,
  } = useGetFetch("/alquileres");
  const { remove, DeleteModal } = useDeleteFetch("/habitaciones");
  const { patch, loading: statusLoading } = usePatchFetch("/habitaciones");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [statusRoom, setStatusRoom] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const occupiedRoomIds = new Set(
    (Array.isArray(alquileres) ? alquileres : [])
      .filter((rental) => ["en_curso", "pendiente_checkout"].includes(rental.estado))
      .flatMap((rental) => rental.habitaciones || [])
      .map((room) => Number(room.habitacion_id)),
  );

  const handleCreate = () => {
    setEditing(null);
    setShowModal(true);
  };

  const handleEdit = (id) => {
    const habitacion = habitaciones?.find(
      (item) => String(item.id) === String(id),
    );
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
        statusError?.response?.data?.message || "No se pudo cambiar el estado de la habitación.",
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

  const columns = [
    { title: "ID", data: "id" },
    {
      title: "Foto",
      data: null,
      orderable: false,
      searchable: false,
      render: (_value, type, room) => {
        if (type !== "display") return "";
        const principalImage = room.imagenes?.find((image) => image.principal)
          || room.imagenes?.[0];
        if (!principalImage) return '<span class="text-muted small">Sin foto</span>';

        return `
          <img
            src="${escapeHtml(`${SERVER_URL}${principalImage.imagen}`)}"
            alt="Habitación ${escapeHtml(room.numero)}"
            width="64"
            height="48"
            style="object-fit: cover; border-radius: 6px;"
          />
        `;
      },
    },
    {
      title: "Número",
      data: "numero",
      render: (value, type) =>
        type === "display" ? escapeHtml(value) : value,
    },
    {
      title: "Piso",
      data: "piso",
      render: (floor) => floorLabels[Number(floor)] || "Sin definir",
    },
    {
      title: "Capacidad",
      data: "capacidad",
      render: (capacity) => `${capacity} personas`,
    },
    {
      title: "Precio por persona",
      data: "precio_por_persona",
      render: (price) => `$${Number(price).toFixed(2)}`,
    },
    {
      title: "Estatus",
      data: "estatus",
      render: (status, type, room) => {
        const occupiedToday = occupiedRoomIds.has(Number(room.id));
        const statusLabel = statusLabels[status] || status;
        if (type !== "display") {
          return occupiedToday ? `${statusLabel} · Ocupada hoy` : statusLabel;
        }
        return `
          <div class="d-flex flex-wrap gap-1">
            <span class="badge ${statusClasses[status] || "bg-secondary"}">${escapeHtml(statusLabel)}</span>
            ${occupiedToday && status !== "ocupada"
              ? '<span class="badge bg-danger">Ocupada hoy</span>'
              : ""}
          </div>
        `;
      },
    },
    {
      title: "Acciones",
      data: "id",
      orderable: false,
      render: (id, type, room) => {
        if (type !== "display") return id;
        return `
          <div class="d-flex flex-wrap gap-1">
            <button type="button" class="btn btn-sm btn-outline-secondary btn-toggle-estatus" data-id="${escapeHtml(id)}" data-estatus="${escapeHtml(room.estatus)}" title="Cambiar estado" aria-label="Cambiar estado de la habitación ${escapeHtml(room.numero)}">${changeStatusIcon}</button>
            <button type="button" class="btn btn-sm btn-outline-primary btn-editar" data-id="${escapeHtml(id)}">Editar</button>
            <button type="button" class="btn btn-sm btn-outline-danger btn-eliminar" data-id="${escapeHtml(id)}">Eliminar</button>
          </div>
        `;
      },
    },
  ];

  return (
    <div className="container-fluid px-2 px-md-4 px-lg-4 py-2">
      <div className="card shadow-sm border-0">
        <div className="card-body p-4">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 mb-5">
            <h3 className="card-title m-0 fw-bold text-dark">
              <FontAwesomeIcon icon={faBed} className="text-primary me-2" />
              Habitaciones
            </h3>

            <button className="btn btn-dark" onClick={handleCreate}>
              + Registrar habitación
            </button>
          </div>

          {occupancyError && (
            <div className="alert alert-warning" role="alert">
              No se pudo consultar la ocupación actual; se muestran los estados administrativos.
            </div>
          )}

          <ReusableDataTable
            data={habitaciones}
            columns={columns}
            loading={loading || occupancyLoading}
            error={error}
            options={{
              columnDefs: [
                { targets: 0, className: "text-center" },
                { targets: 1, className: "text-center" },
                { targets: [2, 3, 4, 5, 6], className: "text-start" },
                { targets: 7, className: "text-center" },
              ],
              language: {
                search: "Buscar:",
                lengthMenu: "Mostrar _MENU_ registros",
                info: "Mostrando _START_ a _END_ de _TOTAL_ registros",
                zeroRecords: "No se encontraron habitaciones",
                emptyTable: "No hay habitaciones registradas",
                paginate: {
                  previous: "Anterior",
                  next: "Siguiente",
                },
              },
            }}
            className="table table-striped table-hover mb-0 custom-table"
            onEdit={handleEdit}
            onDelete={handleDelete}
            onToggleEstatus={handleOpenStatusModal}
          />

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
        </div>
      </div>

      {statusRoom && createPortal(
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
  );
}
