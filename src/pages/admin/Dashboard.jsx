import Calendary from "../../components/admin/Calendary";
import DashboardCards from "../../components/admin/DashboardCards";
import SalesChart from "../../components/admin/SalesChart";
import Activity from "../../components/admin/Activity";
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faKey } from "@fortawesome/free-solid-svg-icons";
import { obtenerTasaEuro } from "../../utils/Tasa";
import CheckInAction from "../../components/admin/CheckInAction.jsx";
import KeyReturnModal from "../../components/admin/KeyReturnModal.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import "../../assets/css/Admin.css";

const obtenerFechaHoy = () => {
    const partes = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Caracas",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        })
            .formatToParts(new Date())
            .map(({ type, value }) => [type, value]),
    );
    return `${partes.year}-${partes.month}-${partes.day}`;
};

const estadosSalida = ["en_curso", "pendiente_checkout", "finalizada"];

export default function Dashboard() {
    const [tasaEuro, setTasaEuro] = useState(null);
    const [isLoadingTasa, setIsLoadingTasa] = useState(true);
    const [showKeyReturnModal, setShowKeyReturnModal] = useState(false);
    const {
        data: alquileres,
        loading: isLoadingAlquileres,
        error: alquileresError,
    } = useGetFetch("/alquileres");
    const fechaHoy = obtenerFechaHoy();
    const salidasDeHoy = (Array.isArray(alquileres) ? alquileres : []).filter(
        (alquiler) =>
            alquiler.fecha_salida === fechaHoy &&
            estadosSalida.includes(alquiler.estado),
    );
    const contarHabitaciones = (alquileresSalida) =>
        alquileresSalida.reduce(
            (total, alquiler) => total + (alquiler.habitaciones?.length || 0),
            0,
        );
    const resumenSalidas = {
        total: contarHabitaciones(salidasDeHoy),
        pendientes: contarHabitaciones(
            salidasDeHoy.filter((alquiler) =>
                ["en_curso", "pendiente_checkout"].includes(alquiler.estado),
            ),
        ),
        completadas: contarHabitaciones(
            salidasDeHoy.filter((alquiler) => alquiler.estado === "finalizada"),
        ),
    };

    useEffect(() => {
        let isMounted = true;

        obtenerTasaEuro().then((tasa) => {
            if (isMounted) {
                setTasaEuro(tasa);
                setIsLoadingTasa(false);
            }
        });

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <main className="dashboard-container">
            <div className="dashboard-content">
                <section className="dashboard-view-header" aria-label="Encabezado del dashboard">
                    <div>
                        <h1>Panel de administración</h1>
                        <p className="dashboard-view-rate" aria-live="polite">
                            Tasa oficial del euro:{" "}
                            {isLoadingTasa
                                ? "consultando..."
                                : tasaEuro
                                    ? `Bs. ${Number(tasaEuro).toLocaleString("es-VE", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}`
                                    : "No disponible"}
                        </p>
                    </div>
                    <div className="dashboard-view-actions">
                        <CheckInAction />
                        <button type="button" onClick={() => setShowKeyReturnModal(true)}>
                            <FontAwesomeIcon icon={faKey} />
                            Entrega de llave
                        </button>
                    </div>
                </section>

                <DashboardCards
                    departureSummary={resumenSalidas}
                    departuresLoading={isLoadingAlquileres}
                    departuresError={Boolean(alquileresError)}
                />
                
                <div className="container-fluid px-3 mt-4">
                    <div className="row g-3 align-items-stretch">
                        <div className="col-12 col-lg-6">
                            <Calendary />
                        </div>
                        <div className="col-12 col-lg-6 dashboard-right-column">
                            <Activity />
                            <SalesChart />
                        </div>
                    </div>
                </div>
            </div>
            <KeyReturnModal
                show={showKeyReturnModal}
                onClose={() => setShowKeyReturnModal(false)}
            />
        </main>
    );
}
