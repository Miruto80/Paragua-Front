import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBed, faPlus } from "@fortawesome/free-solid-svg-icons";
import ReservationCard from "../../components/public/ReservationCard.jsx";
import CancelReservationModal from "../../components/public/CancelReservationModal.jsx";
import "../../assets/css/MyReservations.css";

const initialReservations = [
  {
    grupo_id: "grp-1042",
    codigo: "LP-1042",
    fecha_entrada: "2026-12-28",
    fecha_salida: "2026-12-30",
    noches: 2,
    estado: "confirmada",
    habitaciones: [
      { id: 1, numero: "101", cantidad_personas: 2, subtotal: 50.0 },
      { id: 2, numero: "102", cantidad_personas: 2, subtotal: 60.0 },
    ],
    monto_total: 110.0,
    monto_abono_requerido: 22.0,
    pagos: [
      {
        id: 501,
        estado: "confirmado",
        monto: 22.0,
        referencia: "48291044",
        metodo_pago: "Pago Móvil",
      },
    ],
  },
  {
    grupo_id: "grp-1051",
    codigo: "LP-1051",
    fecha_entrada: "2027-01-09",
    fecha_salida: "2027-01-12",
    noches: 3,
    estado: "pendiente",
    habitaciones: [
      { id: 3, numero: "104", cantidad_personas: 4, subtotal: 132.0 },
    ],
    monto_total: 132.0,
    monto_abono_requerido: 26.4,
    pagos: [
      {
        id: 509,
        estado: "pendiente",
        monto: 26.4,
        referencia: "99104215",
        metodo_pago: "Pago Móvil",
      },
    ],
  },
  {
    grupo_id: "grp-1018",
    codigo: "LP-1018",
    fecha_entrada: "2026-12-12",
    fecha_salida: "2026-12-14",
    noches: 2,
    estado: "pendiente",
    habitaciones: [
      { id: 4, numero: "103", cantidad_personas: 3, subtotal: 72.0 },
    ],
    monto_total: 72.0,
    monto_abono_requerido: 14.4,
    pagos: [
      {
        id: 488,
        estado: "anulado",
        monto: 14.4,
        referencia: "11029384",
        metodo_pago: "Pago Móvil",
        motivo: "El comprobante no coincide con el monto exacto en bolívares.",
      },
    ],
  },
  {
    grupo_id: "grp-0987",
    codigo: "LP-0987",
    fecha_entrada: "2026-11-15",
    fecha_salida: "2026-11-17",
    noches: 2,
    estado: "cancelada",
    habitaciones: [
      { id: 5, numero: "101", cantidad_personas: 2, subtotal: 50.0 },
    ],
    monto_total: 50.0,
    monto_abono_requerido: 10.0,
    pagos: [],
  },
];

export default function MyReservations() {
  const [reservations, setReservations] = useState(initialReservations);
  const [filter, setFilter] = useState("all");
  const [toCancel, setToCancel] = useState(null);

  const counts = useMemo(() => {
    const confirmada = reservations.filter((r) => r.estado === "confirmada").length;
    const pendiente = reservations.filter((r) => r.estado === "pendiente").length;
    const cerradas = reservations.filter((r) =>
      ["cancelada", "completada"].includes(r.estado)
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
        ["cancelada", "completada"].includes(r.estado)
      );
    }
    return reservations.filter((r) => r.estado === filter);
  }, [reservations, filter]);

  const handleConfirmCancel = () => {
    if (!toCancel) return;
    setReservations((prev) =>
      prev.map((item) =>
        item.grupo_id === toCancel.grupo_id
          ? { ...item, estado: "cancelada" }
          : item
      )
    );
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

        {filteredReservations.length === 0 ? (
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