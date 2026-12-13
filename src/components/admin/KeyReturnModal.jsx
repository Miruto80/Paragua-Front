import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faKey,
  faMagnifyingGlass,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { usePatchFetch } from "../../hooks/usePatchFetch.jsx";
import "../../assets/css/KeyReturnModal.css";

function normalizeSearchText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function KeyReturnModal({ show, onClose }) {
  const [search, setSearch] = useState("");
  const [returningKeyId, setReturningKeyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const {
    data: alquileres,
    loading,
    error,
    refetch: refetchAlquileres,
  } = useGetFetch(show ? "/alquileres" : null);
  const { patch, loading: mutationLoading } = usePatchFetch("/alquileres");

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

  const pendingKeys = (Array.isArray(alquileres) ? alquileres : [])
    .filter((rental) => rental.estado === "finalizada")
    .flatMap((rental) =>
      (rental.habitaciones || [])
        .filter((room) => room.estado_llave === "pendiente_devolucion")
        .map((room) => ({
          id: room.id,
          rentalId: rental.id,
          guest: `${rental.cliente?.nombres || ""} ${rental.cliente?.apellidos || ""}`.trim() ||
            `Cliente #${rental.cliente_id}`,
          room: room.habitacion?.numero || room.habitacion_id,
        })),
    );
  const normalizedSearch = normalizeSearchText(search);
  const filteredPendingKeys = pendingKeys.filter((record) =>
    normalizeSearchText(`${record.guest} ${record.room}`).includes(normalizedSearch),
  );

  const updateKeyStatus = async (record, estado) => {
    if (mutationLoading) return;
    setReturningKeyId(record.id);
    setActionError("");
    try {
      await patch(`${record.rentalId}/llaves/${record.id}`, { estado });
      toast.success(
        estado === "devuelta"
          ? "Devolución de llave registrada."
          : "Llave registrada como extraviada.",
      );
      await refetchAlquileres();
    } catch (requestError) {
      const message =
        requestError?.response?.data?.message ||
        "No se pudo registrar la devolución de la llave.";
      setActionError(message);
      toast.error(message);
    } finally {
      setReturningKeyId(null);
    }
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
              {actionError && (
                <div className="alert alert-danger" role="alert">
                  {actionError}
                </div>
              )}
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
                  {loading && (
                    <tr>
                      <td colSpan="4" className="py-4 text-center text-muted">
                        Cargando llaves pendientes...
                      </td>
                    </tr>
                  )}
                  {!loading && error && (
                    <tr>
                      <td colSpan="4" className="py-4 text-center text-danger">
                        No se pudieron cargar las llaves pendientes.
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary ms-2"
                          onClick={() => refetchAlquileres()}
                        >
                          Reintentar
                        </button>
                      </td>
                    </tr>
                  )}
                  {!loading && !error && filteredPendingKeys.map((record) => (
                    <tr key={record.id}>
                      <td>{record.guest}</td>
                      <td>Habitación {record.room}</td>
                      <td>
                        <span className="badge text-bg-warning">
                          Pendiente de devolución
                        </span>
                      </td>
                      <td>
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success px-2 btn-devolver-llave"
                            disabled={mutationLoading}
                            title={`Registrar devolución, habitación ${record.room}`}
                            aria-label={`Registrar devolución de llave de habitación ${record.room}`}
                            onClick={() => updateKeyStatus(record, "devuelta")}
                          >
                            <FontAwesomeIcon icon={faCheck} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger px-2 btn-extraviar-llave"
                            disabled={mutationLoading}
                            title={`Marcar extraviada, habitación ${record.room}`}
                            aria-label={`Marcar llave de habitación ${record.room} como extraviada`}
                            onClick={() => updateKeyStatus(record, "extraviada")}
                          >
                            <FontAwesomeIcon
                              icon={faTriangleExclamation}
                              aria-hidden="true"
                            />
                          </button>
                          {returningKeyId === record.id && (
                            <span className="visually-hidden" role="status">
                              Registrando estado de la llave...
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && !error && filteredPendingKeys.length === 0 && (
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
              {loading
                ? "Cargando..."
                : `${filteredPendingKeys.length} ${
                  filteredPendingKeys.length === 1 ? "llave pendiente" : "llaves pendientes"
                }`}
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
