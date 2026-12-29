import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBed, faCircleExclamation, faPlus } from "@fortawesome/free-solid-svg-icons";
import ReservationCard from "../../components/public/ReservationCard.jsx";
import CancelReservationModal from "../../components/public/CancelReservationModal.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import "../../assets/css/MyReservations.css";

export default function MyReservations() {
  const { data, loading, error } = useGetFetch("/reservas/mis-reservas");
  const [cancelledGroups, setCancelledGroups] = useState(() => new Set());
  const [filter, setFilter] = useState("all");
  const [toCancel, setToCancel] = useState(null);

  const reservations = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.map((item) =>
      cancelledGroups.has(item.grupo_id)
        ? { ...item, estado: "cancelada" }
        : item
    );
  }, [data, cancelledGroups]);

  const counts = useMemo(() => {
    const confirmada = reservations.filter((r) => r.estado === "confirmada").length;
    const pendiente = reservations.filter((r) => r.estado === "pendiente").length;
    const cerradas = reservations.filter((r) =>
      ["cancelada", "finalizada", "completada"].includes(r.estado)
    ).length;

    return {
      all: reservations.length,
      confirmada,
      pendiente,
      cerradas,
    };
  }, [reservations]);

  const filteredReservations = useMemo(() => {
    if (filter === "all") return reservations;
    if (filter === "cerradas") {
      return reservations.filter((r) =>
        ["cancelada", "finalizada", "completada"].includes(r.estado)
      );
    }
    return reservations.filter((r) => r.estado === filter);
  }, [reservations, filter]);

  const handleConfirmCancel = () => {
    if (!toCancel) return;
    const targetId = toCancel.grupo_id;
    setCancelledGroups((prev) => {
      const next = new Set(prev);
      next.add(targetId);
      return next;
    });
    setToCancel(null);
  };

  return (
    <main className="my-reservations-page">
      <div className="my-reservations-container">
        <header className="my-reservations-header">
          <div>
            <span className="my-reservations-eyebrow">Portal del huésped</span>
            <h1 className="my-reservations-title">Mis reservas</h1>
            <p className="my-reservations-subtitle">
              Consulta el estado de tu abono del 20%, el saldo restante y tus fechas de estadía.
            </p>
          </div>

          <Link to="/habitaciones" className="my-reservations-cta">
            <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
            Nueva reserva
          </Link>
        </header>

        <section className="my-reservations-stats" aria-label="Resumen de reservas">
          <article className="my-res-stat">
            <span>Confirmadas</span>
            <strong>{counts.confirmada}</strong>
          </article>
          <article className="my-res-stat is-warning">
            <span>Pendientes</span>
            <strong>{counts.pendiente}</strong>
          </article>
          <article className="my-res-stat is-muted">
            <span>Canceladas / Finalizadas</span>
            <strong>{counts.cerradas}</strong>
          </article>
        </section>

        <div className="my-reservations-tabs" role="tablist" aria-label="Filtrar mis reservas">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            className={`my-res-tab ${filter === "all" ? "is-active" : ""}`}
            onClick={() => setFilter("all")}
          >
            Todas <span>{counts.all}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "confirmada"}
            className={`my-res-tab ${filter === "confirmada" ? "is-active" : ""}`}
            onClick={() => setFilter("confirmada")}
          >
            Confirmadas <span>{counts.confirmada}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "pendiente"}
            className={`my-res-tab ${filter === "pendiente" ? "is-active" : ""}`}
            onClick={() => setFilter("pendiente")}
          >
            Pendientes <span>{counts.pendiente}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "cerradas"}
            className={`my-res-tab ${filter === "cerradas" ? "is-active" : ""}`}
            onClick={() => setFilter("cerradas")}
          >
            Historial <span>{counts.cerradas}</span>
          </button>
        </div>

        {loading ? (
          <section className="my-reservations-empty" role="status">
            <p>Cargando tus reservas...</p>
          </section>
        ) : error ? (
          <section className="my-reservations-empty" role="alert">
            <FontAwesomeIcon icon={faCircleExclamation} aria-hidden="true" />
            <h2>No se pudieron cargar tus reservas</h2>
            <p>{typeof error === "string" ? error : "Intenta de nuevo en unos momentos."}</p>
          </section>
        ) : filteredReservations.length === 0 ? (
          <section className="my-reservations-empty" role="status">
            <FontAwesomeIcon icon={faBed} aria-hidden="true" />
            <h2>No hay reservas en esta vista</h2>
            <p>Cuando hagas una reservación aparecerá aquí con el seguimiento de tu pago.</p>
            <Link to="/habitaciones" className="my-reservations-cta">
              Explorar habitaciones
            </Link>
          </section>
        ) : (
          <div className="my-reservations-list">
            {filteredReservations.map((reservation) => (
              <ReservationCard
                key={reservation.grupo_id}
                reservation={reservation}
                onRequestCancel={setToCancel}
              />
            ))}
          </div>
        )}
      </div>

      <CancelReservationModal
        reservation={toCancel}
        onClose={() => setToCancel(null)}
        onConfirm={handleConfirmCancel}
      />
    </main>
  );
}