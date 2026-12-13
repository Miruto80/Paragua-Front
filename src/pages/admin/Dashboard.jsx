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
const estadosAlquilerOcupandoHabitacion = ["en_curso", "pendiente_checkout"];

const obtenerSaldoReservaEnCentimos = (reserva) => {
    const montoTotal = Number(reserva.monto_total);
    if (!Number.isFinite(montoTotal) || montoTotal < 0) return null;

    let montoPagado = 0;
    for (const pago of reserva.pagos || []) {
        if (pago.estado !== "confirmado" || pago.tipo !== "pago") continue;
        const monto = Number(pago.monto);
        if (!Number.isFinite(monto) || monto < 0) return null;

        if (pago.moneda === "EUR") {
            montoPagado += Math.round(monto * 100);
        } else if (pago.moneda === "VES") {
            const tasaCambio = Number(pago.tasa_cambio);
            if (!Number.isFinite(tasaCambio) || tasaCambio <= 0) return null;
            montoPagado += Math.round((monto / tasaCambio) * 100);
        } else {
            return null;
        }
    }

    return Math.max(Math.round(montoTotal * 100) - montoPagado, 0);
};

export default function Dashboard() {
    const [tasaEuro, setTasaEuro] = useState(null);
    const [isLoadingTasa, setIsLoadingTasa] = useState(true);
    const [showKeyReturnModal, setShowKeyReturnModal] = useState(false);
    const {
        data: alquileres,
        loading: isLoadingAlquileres,
        error: alquileresError,
    } = useGetFetch("/alquileres");
    const {
        data: habitaciones,
        loading: isLoadingHabitaciones,
        error: habitacionesError,
    } = useGetFetch("/habitaciones");
    const {
        data: reservas,
        loading: isLoadingReservas,
        error: reservasError,
    } = useGetFetch("/reservas");
    const fechaHoy = obtenerFechaHoy();
    const alquileresList = Array.isArray(alquileres) ? alquileres : [];
    const salidasDeHoy = alquileresList.filter(
        (alquiler) =>
            alquiler.fecha_salida === fechaHoy &&
            estadosSalida.includes(alquiler.estado),
    );
    const contarHabitaciones = (alquileresSalida) =>
        alquileresSalida.reduce(
            (total, alquiler) => total + (alquiler.habitaciones?.length || 0),
            0,
        );
    const habitacionesList = Array.isArray(habitaciones) ? habitaciones : [];
    const habitacionesOperativas = habitacionesList.filter(
        (habitacion) => habitacion.estatus !== "inactiva",
    );
    const idsHabitacionesOperativas = new Set(
        habitacionesOperativas.map((habitacion) => Number(habitacion.id)),
    );
    const idsHabitacionesOcupadas = new Set(
        alquileresList
            .filter((alquiler) =>
                estadosAlquilerOcupandoHabitacion.includes(alquiler.estado),
            )
            .flatMap((alquiler) => alquiler.habitaciones || [])
            .map((habitacion) => Number(habitacion.habitacion_id))
            .filter((id) => idsHabitacionesOperativas.has(id)),
    );
    const resumenOcupacion = {
        ocupadas: idsHabitacionesOcupadas.size,
        total: habitacionesOperativas.length,
        disponibles: Math.max(
            habitacionesOperativas.length - idsHabitacionesOcupadas.size,
            0,
        ),
    };
    const reservasList = Array.isArray(reservas) ? reservas : [];
    let saldoPendienteCentimos = 0;
    let cantidadReservasPorCobrar = 0;
    let saldoPendienteNoCalculable = false;
    for (const reserva of reservasList) {
        if (reserva.estado === "cancelada") continue;
        const saldo = obtenerSaldoReservaEnCentimos(reserva);
        if (saldo === null) {
            saldoPendienteNoCalculable = true;
            break;
        }
        if (saldo > 0) {
            cantidadReservasPorCobrar += 1;
            saldoPendienteCentimos += saldo;
        }
    }
    const resumenReservasPorCobrar = {
        cantidad: cantidadReservasPorCobrar,
        saldoCentimos: saldoPendienteCentimos,
    };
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
                    occupancySummary={resumenOcupacion}
                    occupancyLoading={isLoadingAlquileres || isLoadingHabitaciones}
                    occupancyError={Boolean(alquileresError || habitacionesError)}
                    pendingReservationsSummary={resumenReservasPorCobrar}
                    pendingReservationsLoading={isLoadingReservas}
                    pendingReservationsError={Boolean(reservasError || saldoPendienteNoCalculable)}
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
