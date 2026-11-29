import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClipboardList } from "@fortawesome/free-solid-svg-icons";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";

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

export default function Reservations() {
  const { data: reservas, loading, error } = useGetFetch("/reservas");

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
      render: (amount) => `$${Number(amount).toFixed(2)}`,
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
  ];

  return (
    <div className="container-fluid px-2 px-md-4 px-lg-4 py-2">
      <div className="card shadow-sm border-0">
        <div className="card-body p-4">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 mb-5">
            <h3 className="card-title m-0 fw-bold text-dark">
              <FontAwesomeIcon
                icon={faClipboardList}
                className="text-primary me-2"
              />
              Reservas
            </h3>
          </div>

          <ReusableDataTable
            data={reservas}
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
  );
}
