import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse, faPlus } from "@fortawesome/free-solid-svg-icons";
import RentalModal from "../../components/admin/RentalModal.jsx";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";

const statusLabels = {
  en_curso: "En curso",
  finalizada: "Finalizado",
  cancelada: "Cancelado",
};

const statusClasses = {
  en_curso: "bg-primary",
  finalizada: "bg-secondary",
  cancelada: "bg-danger",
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
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export default function Rent() {
  const [showRentalModal, setShowRentalModal] = useState(false);
  const { data: alquileres, loading, error } = useGetFetch("/alquileres");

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
      title: "Reserva",
      data: null,
      render: (_value, type, rental) => {
        const label = rental.reserva ? `#${rental.reserva.id}` : "Sin reserva";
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
      title: "Noches",
      data: "noches",
      render: (nights) => `${nights} ${Number(nights) === 1 ? "noche" : "noches"}`,
    },
    {
      title: "Monto total",
      data: "monto_total",
      render: (amount) => `$${Number(amount).toFixed(2)}`,
    },
    {
      title: "Atendido por",
      data: null,
      render: (_value, type, rental) => {
        const user = rental.usuario;
        const label = user
          ? `${user.nombres} ${user.apellidos}`.trim()
          : "Sin asignar";
        return type === "display" ? escapeHtml(label) : label;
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
  ];

  return (
    <div className="container-fluid px-2 px-md-4 px-lg-4 py-2">
      <div className="card shadow-sm border-0">
        <div className="card-body p-4">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 mb-5">
            <h3 className="card-title m-0 fw-bold text-dark">
              <FontAwesomeIcon icon={faHouse} className="text-primary me-2" />
              Alquileres
            </h3>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowRentalModal(true)}
            >
              <FontAwesomeIcon icon={faPlus} className="me-2" />
              Nuevo check-in
            </button>
          </div>

          <ReusableDataTable
            data={alquileres}
            columns={columns}
            loading={loading}
            error={error}
            options={{
              columnDefs: [
                { targets: 0, className: "text-center" },
                { targets: [1, 2, 3, 4, 5, 6, 7, 8, 9], className: "text-start" },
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
      <RentalModal
        show={showRentalModal}
        onClose={() => setShowRentalModal(false)}
      />
    </div>
  );
}
