import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers } from "@fortawesome/free-solid-svg-icons";
import ReusableDataTable from "../../components/common/ReusableDataTable.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import "../../assets/css/Admin.css";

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
    <div className="admin-page-container">
      <div className="admin-page-content">
        <section className="admin-page-header" aria-label="Encabezado de usuarios">
          <div className="admin-header-copy">
            <h1 className="admin-page-title">
              <FontAwesomeIcon
                icon={faUsers}
                className="admin-page-title__icon"
                aria-hidden="true"
              />
              Usuarios
            </h1>
            <p className="admin-header-description">
              Gestionar usuarios y sus datos de acceso.
            </p>
          </div>
        </section>

        <div className="container-fluid px-3 admin-table-section">
          <div className="row g-3">
            <div className="col-12">
              <div className="card border-0 shadow-sm rounded-4">
                <div className="card-header bg-white border-0 px-3 px-md-4 pt-3">
                  <h2 className="h5 mb-0">Listado de usuarios</h2>
                </div>
                <div className="card-body px-3 px-md-4">
                  <div className="table-responsive">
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
