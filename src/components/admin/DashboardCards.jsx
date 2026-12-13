import {
    faBed,
    faCalendarCheck,
    faCalendarXmark,
    faChartLine,
    faMoneyBillWave,
} from "@fortawesome/free-solid-svg-icons";

import DashboardCard from "./DashboardCard";
import "../../assets/css/DashboardCards.css";

export default function DashboardCards({
    departureSummary,
    departuresLoading,
    departuresError,
    occupancySummary,
    occupancyLoading,
    occupancyError,
    pendingReservationsSummary,
    pendingReservationsLoading,
    pendingReservationsError,
}) {
    const departureCardValue = departuresError
        ? "No disponible"
        : departuresLoading
            ? "Cargando..."
            : `${departureSummary.total} ${departureSummary.total === 1 ? "habitación" : "habitaciones"}`;
    const departureCardDescription = departuresError
        ? "No se pudieron cargar las salidas de hoy"
        : departuresLoading
            ? "Consultando alquileres..."
            : `${departureSummary.pendientes} ${departureSummary.pendientes === 1 ? "pendiente" : "pendientes"} de checkout · ${departureSummary.completadas} ${departureSummary.completadas === 1 ? "completada" : "completadas"} · límite 12:00 PM`;
    const occupancyCardValue = occupancyError
        ? "No disponible"
        : occupancyLoading
            ? "Cargando..."
            : `${occupancySummary.ocupadas} / ${occupancySummary.total} hab.`;
    const occupancyCardDescription = occupancyError
        ? "No se pudo consultar la ocupación actual"
        : occupancyLoading
            ? "Consultando habitaciones..."
            : `${occupancySummary.disponibles} habitaciones disponibles hoy`;
    const pendingReservationsCardValue = pendingReservationsError
        ? "No disponible"
        : pendingReservationsLoading
            ? "Cargando..."
            : `${pendingReservationsSummary.cantidad} ${
                pendingReservationsSummary.cantidad === 1 ? "reserva" : "reservas"
            }`;
    const pendingReservationsCardDescription = pendingReservationsError
        ? "No se pudieron calcular los saldos"
        : pendingReservationsLoading
            ? "Calculando saldos..."
            : pendingReservationsSummary.saldoCentimos > 0
                ? `€${(pendingReservationsSummary.saldoCentimos / 100).toLocaleString("es-VE", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                })} por cobrar en recepción`
                : "No hay saldos pendientes";
    const cards = [
        {
            title: "Entradas de Hoy",
            value: "4 habitaciones",
            description: "2 confirmadas • 2 pendientes por llegar",
            icon: faCalendarCheck,
            color: "#8C4A32",
        },
        {
            title: "Salidas de Hoy",
            value: departureCardValue,
            description: departureCardDescription,
            icon: faCalendarXmark,
            color: "#D97706",
        },
        {
            title: "Ocupación Actual",
            value: occupancyCardValue,
            description: occupancyCardDescription,
            icon: faBed,
            color: "#289FB7",
        },
        {
            title: "Saldos Pendientes",
            value: pendingReservationsCardValue,
            description: pendingReservationsCardDescription,
            icon: faMoneyBillWave,
            color: "#D97706",
        },
        {
            title: "Ingresos del Mes",
            value: "$ 1.250",
            description: "Total acumulado del mes (muestra)",
            icon: faChartLine,
            color: "#2E7D5B",
        },
    ];

    return (
        <section className="dashboard-summary" aria-label="Resumen de hoy">
            <div className="dashboard-cards-grid">
                {cards.map((card) => (
                    <DashboardCard key={card.title} {...card} />
                ))}
            </div>
        </section>
    );
}