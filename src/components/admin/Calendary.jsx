import { useState } from "react";
import FullCalendar from "@fullcalendar/react";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import esLocale from "@fullcalendar/react/locales/es";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import "../../assets/css/Calendary.css";

const reservationColors = {
  pendiente: "#d39e00",
  confirmada: "#198754",
  en_curso: "#0d6efd",
  finalizada: "#6c757d",
  cancelada: "#dc3545",
};

const statusLabels = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  en_curso: "En curso",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
};

function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = String(value).split("-").map(Number);
  return new Intl.DateTimeFormat("es-VE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export default function Calendary() {
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const { data: reservations = [], loading, error } = useGetFetch("/reservas");

  const events = (Array.isArray(reservations) ? reservations : [])
    .filter((reservation) => reservation.fecha_entrada && reservation.fecha_salida)
    .map((reservation) => {
      const clientName = `${reservation.cliente?.nombres ?? ""} ${reservation.cliente?.apellidos ?? ""}`.trim();
      const roomNumber = reservation.habitacion?.numero;
      const title = `Hab. ${roomNumber ?? reservation.habitacion_id} · ${clientName || `Cliente #${reservation.cliente_id}`}`;

      return {
        id: String(reservation.id),
        title,
        start: reservation.fecha_entrada,
        end: reservation.fecha_salida,
        backgroundColor: reservationColors[reservation.estado] || "#6c757d",
        borderColor: reservationColors[reservation.estado] || "#6c757d",
        textColor: reservation.estado === "pendiente" ? "#212529" : "#fff",
        extendedProps: { reservation },
        classNames: reservation.estado === "cancelada" ? ["reservation-cancelled"] : [],
      };
    });

  return (
    <section className="dashboard-calendar">
      {selectedDate && (
        <p className="dashboard-calendar-selected">
          Fecha seleccionada:{" "}
          {selectedDate.toLocaleDateString("es-VE", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      )}
      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin, classicThemePlugin]}
        initialView="dayGridMonth"
        locale={esLocale}
        events={events}
        todayText="Hoy"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "",
        }}
        height={480}
        fixedWeekCount={false}
        dayMaxEvents
        dateClick={({ date }) => setSelectedDate(date)}
        eventClick={({ event }) => setSelectedReservation(event.extendedProps.reservation)}
      />

      {loading && <p className="dashboard-calendar-status" role="status">Cargando reservas...</p>}
      {error && (
        <p className="dashboard-calendar-status dashboard-calendar-error" role="alert">
          No se pudieron cargar las reservas.
        </p>
      )}

      {selectedReservation && (
        <div
          className="dashboard-calendar-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedReservation(null);
          }}
        >
          <section
            className="dashboard-calendar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-detail-title"
          >
            <div className="dashboard-calendar-modal-header">
              <div>
                <span className="dashboard-calendar-modal-label">Reserva #{selectedReservation.id}</span>
                <h2 id="reservation-detail-title">Detalles de la reserva</h2>
              </div>
              <button
                type="button"
                className="dashboard-calendar-modal-close"
                onClick={() => setSelectedReservation(null)}
                aria-label="Cerrar detalles"
              >
                ×
              </button>
            </div>

            <div className="dashboard-calendar-modal-body">
              <dl>
                <div>
                  <dt>Cliente</dt>
                  <dd>
                    {`${selectedReservation.cliente?.nombres ?? ""} ${selectedReservation.cliente?.apellidos ?? ""}`.trim() ||
                      `Cliente #${selectedReservation.cliente_id}`}
                  </dd>
                </div>
                <div>
                  <dt>Habitación</dt>
                  <dd>
                    {selectedReservation.habitacion?.numero
                      ? `N.º ${selectedReservation.habitacion.numero}`
                      : `#${selectedReservation.habitacion_id}`}
                  </dd>
                </div>
                <div>
                  <dt>Entrada</dt>
                  <dd>{formatDate(selectedReservation.fecha_entrada)}</dd>
                </div>
                <div>
                  <dt>Salida</dt>
                  <dd>{formatDate(selectedReservation.fecha_salida)}</dd>
                </div>
                <div>
                  <dt>Huéspedes</dt>
                  <dd>{selectedReservation.cantidad_personas}</dd>
                </div>
                <div>
                  <dt>Duración</dt>
                  <dd>{selectedReservation.noches} noches</dd>
                </div>
                <div>
                  <dt>Monto total</dt>
                  <dd>€{Number(selectedReservation.monto_total || 0).toFixed(2)}</dd>
                </div>
                <div>
                  <dt>Estado</dt>
                  <dd>
                    <span
                      className="dashboard-calendar-status-badge"
                      style={{ backgroundColor: reservationColors[selectedReservation.estado] || "#6c757d" }}
                    >
                      {statusLabels[selectedReservation.estado] || selectedReservation.estado}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="dashboard-calendar-modal-actions">
              <button type="button" onClick={() => setSelectedReservation(null)}>
                Cerrar
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
