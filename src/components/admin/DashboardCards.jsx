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
            value: "12 / 15 Hab.",
            description: "3 habitaciones disponibles para hoy",
            icon: faBed,
            color: "#289FB7",
        },
        {
            title: "Saldos Pendientes",
            value: "3 reservas",
            description: "Por cobrar en recepción",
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