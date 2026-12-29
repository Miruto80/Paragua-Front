import { useRef, useEffect } from "react";
import DataTable from "datatables.net-react";
import DT from "datatables.net-bs5";
import "datatables.net-bs5/css/dataTables.bootstrap5.css";

function LoadingState({ columns = 5, skeleton = false }) {
  if (skeleton) {
    return (
      <div className="reservations-skeleton" role="status" aria-label="Cargando reservas">
        <span className="visually-hidden">Cargando reservas...</span>
        {Array.from({ length: 5 }, (_, row) => (
          <div className="reservations-skeleton__row" key={row}>
            {Array.from({ length: columns }, (_, column) => (
              <span
                className={`reservations-skeleton__cell reservations-skeleton__cell--${column % 4}`}
                key={column}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="d-flex flex-column justify-content-center align-items-center py-5 my-4">
      <div className="spinner-border text-primary mb-3" role="status" style={{ width: "3rem", height: "3rem" }}>
        <span className="visually-hidden">Cargando...</span>
      </div>
      <p className="text-muted fw-medium">Cargando información, por favor espera...</p>
    </div>
  );
}

function ErrorState({ message }) {
  return (
    <div className="alert alert-danger border-0 shadow-sm rounded-4 p-4 my-3 text-center" role="alert">
      <h5 className="alert-heading fw-bold mb-1">¡algo salió mal!</h5>
      <p className="mb-0 text-muted small">
        {message || "No se pudieron cargar los datos correctamente. Inténtalo de nuevo más tarde."}
      </p>
    </div>
  );
}

export default function ReusableDataTable({
  columns,
  data,
  loading,
  error,
  options = {},
  className,
  onEdit,
  onDelete,
  onView,
  onConfirm,
  onReject,
  onAvanzar,
  onQuote,
  onProduction,
  onImagePreview,
  onToggleEstatus,
  onCancel,
  onCheckOut,
  onRenew,
  onKeyReturn,
  onKeyLost,
  onRentCheckIn,
  tableRef,
  loadingSkeleton = false,
}) {
  DataTable.use(DT);
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleClick = (e) => {
      const editBtn = e.target.closest(".btn-editar");
      const delBtn = e.target.closest(".btn-eliminar");
      const viewBtn = e.target.closest(".btn-ver-pedidos, .btn-ver-producto");
      const confirmBtn = e.target.closest(".btn-confirmar");
      const rejectBtn = e.target.closest(".btn-rechazar");
      const avanzarBtn = e.target.closest(".btn-avanzar");
      const quoteBtn = e.target.closest(".btn-cotizar");
      const productionBtn = e.target.closest(".btn-produccion");
      const imagePreviewBtn = e.target.closest(".btn-image-preview");
      const toggleEstatusBtn = e.target.closest(".btn-toggle-estatus");
      const cancelBtn = e.target.closest(".btn-cancelar-reserva");
      const checkOutBtn = e.target.closest(".btn-checkout-alquiler");
      const keyReturnBtn = e.target.closest(".btn-devolver-llave");
      const keyLostBtn = e.target.closest(".btn-extraviar-llave");
      const rentCheckInBtn = e.target.closest(".btn-pasar-alquiler");
      const renewBtn = e.target.closest(".btn-renovar-alquiler");

      if (editBtn && onEdit) onEdit(editBtn.dataset.id);
      if (delBtn && onDelete) onDelete(delBtn.dataset.id);
      if (viewBtn && onView) onView(viewBtn.dataset.id);
      if (confirmBtn && onConfirm) onConfirm(confirmBtn.dataset.id);
      if (rejectBtn && onReject) onReject(rejectBtn.dataset.id);
      if (avanzarBtn && onAvanzar) onAvanzar(avanzarBtn.dataset.id);
      if (quoteBtn && onQuote) onQuote(quoteBtn.dataset.id);
      if (productionBtn && onProduction) onProduction(productionBtn.dataset.id);
      if (imagePreviewBtn && onImagePreview) onImagePreview(imagePreviewBtn.dataset.image);
      if (toggleEstatusBtn && onToggleEstatus) {
        onToggleEstatus(toggleEstatusBtn.dataset.id, toggleEstatusBtn.dataset.estatus);
      }
      if (cancelBtn && onCancel) onCancel(cancelBtn.dataset.id);
      if (checkOutBtn && onCheckOut) onCheckOut(checkOutBtn.dataset.id);
      if (keyReturnBtn && onKeyReturn) {
        onKeyReturn(keyReturnBtn.dataset.alquilerId, keyReturnBtn.dataset.habitacionAlquilerId);
      }
      if (keyLostBtn && onKeyLost) {
        onKeyLost(keyLostBtn.dataset.alquilerId, keyLostBtn.dataset.habitacionAlquilerId);
      }
      if (rentCheckInBtn && onRentCheckIn) onRentCheckIn(rentCheckInBtn.dataset.id);
      if (renewBtn && onRenew) onRenew(renewBtn.dataset.id);
    };

    container.addEventListener("click", handleClick);
    return () => container.removeEventListener("click", handleClick);
  }, [data, onEdit, onDelete, onView, onConfirm, onReject, onAvanzar, onQuote, onProduction, onImagePreview, onToggleEstatus, onCancel, onCheckOut, onKeyReturn, onKeyLost, onRentCheckIn , onRenew]);

  if (loading) return <LoadingState columns={columns?.length} skeleton={loadingSkeleton} />;
  if (error) return <ErrorState message={error?.message || error} />;

  return (
    <div ref={containerRef}>
      <DataTable ref={tableRef} data={data} columns={columns} options={options} className={className} />
    </div>
  );
}