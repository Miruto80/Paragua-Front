import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faCheckDouble,
  faEnvelopeOpen,
  faEnvelope,
  faCalendarCheck,
  faBed,
  faMoneyBillWave,
} from "@fortawesome/free-solid-svg-icons";
import "../../assets/css/Admin.css";
import "../../assets/css/Notifications.css";

const initialNotifications = [
  {
    id: 1,
    category: "reserva",
    title: "Nueva reserva pendiente de confirmar",
    detail: "Habitación 102 · Entrada estimada hoy a las 3:00 PM (abono 20% reportado).",
    time: "Hace 12 min",
    read: false,
  },
  {
    id: 2,
    category: "pago",
    title: "Pago parcial registrado en recepción",
    detail: "Alquiler #48 · Conversión de reserva a alquiler lista para validar.",
    time: "Hace 45 min",
    read: false,
  },
  {
    id: 3,
    category: "habitacion",
    title: "Habitación 104 marcada en limpieza",
    detail: "Check-out completado a la 1:00 PM. Pendiente pasar a Activa.",
    time: "Hace 2 h",
    read: true,
  },
  {
    id: 4,
    category: "reserva",
    title: "Solicitud de cancelación con motivo",
    detail: "Reserva #119 · Revisar historial antes de liberar el cupo.",
    time: "Ayer",
    read: true,
  },
];

const categoryIcons = {
  reserva: faCalendarCheck,
  pago: faMoneyBillWave,
  habitacion: faBed,
};

export default function Notifications() {
  const [items, setItems] = useState(initialNotifications);
  const [filter, setFilter] = useState("all"); // "all" | "unread" | "read"

  const unreadCount = useMemo(
    () => items.filter((item) => !item.read).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    if (filter === "unread") return items.filter((item) => !item.read);
    if (filter === "read") return items.filter((item) => item.read);
    return items;
  }, [items, filter]);

  const toggleRead = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, read: !item.read } : item
      )
    );
  };

  const markAllAsRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  return (
    <main className="dashboard-container">
      <div className="dashboard-content">
        <div className="container-fluid notifications-page">
          <header className="notifications-header">
            <div>
              <h1 className="notifications-title">
                <FontAwesomeIcon icon={faBell} aria-hidden="true" />
                Notificaciones
                {unreadCount > 0 && (
                  <span className="notifications-badge">{unreadCount} sin leer</span>
                )}
              </h1>
              <p className="notifications-subtitle">
                Avisos de reservas, pagos y estado de habitaciones en recepción.
              </p>
            </div>

            <button
              type="button"
              className="notifications-mark-all-btn"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <FontAwesomeIcon icon={faCheckDouble} aria-hidden="true" />
              Marcar todas como leídas
            </button>
          </header>

          <section className="notifications-surface" aria-label="Listado de notificaciones">
            <div className="notifications-filters" role="tablist" aria-label="Filtrar notificaciones">
              <button
                type="button"
                role="tab"
                aria-selected={filter === "all"}
                className={`notifications-filter-btn ${filter === "all" ? "is-active" : ""}`}
                onClick={() => setFilter("all")}
              >
                Todas <span>{items.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === "unread"}
                className={`notifications-filter-btn ${filter === "unread" ? "is-active" : ""}`}
                onClick={() => setFilter("unread")}
              >
                No leídas <span>{unreadCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === "read"}
                className={`notifications-filter-btn ${filter === "read" ? "is-active" : ""}`}
                onClick={() => setFilter("read")}
              >
                Leídas <span>{items.length - unreadCount}</span>
              </button>
            </div>

            {filteredItems.length === 0 ? (
              <div className="notifications-empty">
                No hay notificaciones en esta vista.
              </div>
            ) : (
              <ul className="notifications-list">
                {filteredItems.map((item) => {
                  const Icon = categoryIcons[item.category] || faBell;
                  return (
                    <li
                      key={item.id}
                      className={`notification-row ${item.read ? "is-read" : "is-unread"}`}
                    >
                      <div className="notification-row__icon" aria-hidden="true">
                        <FontAwesomeIcon icon={Icon} />
                      </div>

                      <div className="notification-row__body">
                        <div className="notification-row__top">
                          <h2 className="notification-row__title">
                            {!item.read && <span className="notification-dot" aria-hidden="true" />}
                            {item.title}
                          </h2>
                          <span className="notification-row__time">{item.time}</span>
                        </div>
                        <p className="notification-row__detail">{item.detail}</p>
                      </div>

                      <div className="notification-row__actions">
                        <button
                          type="button"
                          className={`notification-toggle-btn ${
                            item.read ? "is-read" : "is-unread"
                          }`}
                          onClick={() => toggleRead(item.id)}
                          aria-pressed={item.read}
                        >
                          <FontAwesomeIcon
                            icon={item.read ? faEnvelope : faEnvelopeOpen}
                            aria-hidden="true"
                          />
                          <span>{item.read ? "Marcar no leída" : "Marcar leída"}</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}