import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faKey, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import "../../assets/css/KeyReturnModal.css";

const demoKeyReturns = [
  { id: 1, guest: "María Gómez", room: "203", estado_llave: "pendiente_devolucion" },
  { id: 2, guest: "Carlos Pérez", room: "108", estado_llave: "pendiente_devolucion" },
  { id: 3, guest: "Ana Rodríguez", room: "305", estado_llave: "devuelta" },
];

function normalizeSearchText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function KeyReturnModal({ show, onClose }) {
  const [search, setSearch] = useState("");
  const [keyReturns, setKeyReturns] = useState(demoKeyReturns);

  useEffect(() => {
    if (!show) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
    };
  }, [show, onClose]);

  if (!show) return null;

  const normalizedSearch = normalizeSearchText(search);
  const pendingKeys = keyReturns
    .filter((record) => record.estado_llave === "pendiente_devolucion")
    .filter((record) =>
      normalizeSearchText(`${record.guest} ${record.room}`).includes(normalizedSearch),
    );

  const markKeyAsReturned = (keyId) => {
    setKeyReturns((currentRecords) =>
      currentRecords.map((record) =>
        record.id === keyId
          ? { ...record, estado_llave: "devuelta" }
          : record,
      ),
    );
  };

  return (
    <div
      className="modal fade show d-block key-return-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="key-return-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <div>
              <span className="key-return-modal-eyebrow">Recepción</span>
              <h2 className="modal-title fs-5" id="key-return-modal-title">
                <FontAwesomeIcon icon={faKey} className="me-2" aria-hidden="true" />
                Llaves pendientes de devolución
              </h2>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              aria-label="Cerrar"
              onClick={onClose}
            />
          </div>

          <div className="modal-body">
            <label className="form-label" htmlFor="key-return-search">
              Buscar huésped o habitación
            </label>
            <div className="input-group mb-3">
              <span className="input-group-text" aria-hidden="true">
                <FontAwesomeIcon icon={faMagnifyingGlass} />
              </span>
              <input
                id="key-return-search"
                type="search"
                className="form-control"
                placeholder="Nombre o número de habitación"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Huésped</th>
                    <th scope="col">Habitación</th>
                    <th scope="col">Estado de llave</th>
                    <th scope="col">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingKeys.map((record) => (
                    <tr key={record.id}>
                      <td>{record.guest}</td>
                      <td>Habitación {record.room}</td>
                      <td>
                        <span className="badge text-bg-warning">
                          Pendiente de devolución
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success"
                          aria-label={`Registrar devolución de llave de habitación ${record.room}`}
                          onClick={() => markKeyAsReturned(record.id)}
                        >
                          Registrar devolución
                        </button>
                      </td>
                    </tr>
                  ))}
                  {pendingKeys.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-4 text-center text-muted">
                        {search
                          ? "No hay llaves pendientes que coincidan con la búsqueda."
                          : "No hay llaves pendientes de devolución."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="key-return-result-count mb-0 mt-3" aria-live="polite">
              {pendingKeys.length} {pendingKeys.length === 1 ? "llave pendiente" : "llaves pendientes"}
            </p>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
