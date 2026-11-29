import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers } from "@fortawesome/free-solid-svg-icons";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";

const roleLabels = {
  admin: "Administrador",
  recepcionista: "Recepcionista",
  cliente: "Cliente",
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

export default function Users() {
  const { data: usuarios, loading, error } = useGetFetch("/usuarios");

  const columns = [
    { title: "ID", data: "id" },
    {
      title: "Nombre",
      data: null,
      render: (_value, type, user) => {
        const name = `${user.nombres ?? ""} ${user.apellidos ?? ""}`.trim();
        return type === "display" ? escapeHtml(name || "—") : name;
      },
    },
    {
      title: "Cédula",
      data: "cedula",
      render: (value, type) =>
        type === "display" ? escapeHtml(value || "—") : value,
    },
    {
      title: "Correo",
      data: "email",
      render: (value, type) =>
        type === "display" ? escapeHtml(value || "—") : value,
    },
    {
      title: "Teléfono",
      data: "telefono",
      render: (value, type) =>
        type === "display" ? escapeHtml(value || "—") : value,
    },
    {
      title: "Rol",
      data: null,
      render: (_value, type, user) => {
        const role = user.rol?.nombre || "";
        const label = roleLabels[role] || role || "Sin rol";
        return type === "display" ? escapeHtml(label) : label;
      },
    },
    {
      title: "Estado",
      data: "activo",
      render: (active, type) => {
        const label = active ? "Activo" : "Inactivo";
        if (type !== "display") return label;
        return `<span class="badge ${active ? "bg-success" : "bg-secondary"}">${label}</span>`;
      },
    },
  ];

  return (
    <div className="container-fluid px-2 px-md-4 px-lg-4 py-2">
      <div className="card shadow-sm border-0">
        <div className="card-body p-4">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 mb-5">
            <h3 className="card-title m-0 fw-bold text-dark">
              <FontAwesomeIcon icon={faUsers} className="text-primary me-2" />
              Usuarios
            </h3>
          </div>

          <ReusableDataTable
            data={usuarios}
            columns={columns}
            loading={loading}
            error={error}
            options={{
              columnDefs: [
                { targets: 0, className: "text-center" },
                { targets: [1, 2, 3, 4, 5, 6], className: "text-start" },
              ],
              language: {
                search: "Buscar:",
                lengthMenu: "Mostrar _MENU_ registros",
                info: "Mostrando _START_ a _END_ de _TOTAL_ registros",
                zeroRecords: "No se encontraron usuarios",
                emptyTable: "No hay usuarios registrados",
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
