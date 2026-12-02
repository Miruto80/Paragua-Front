import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBed, faCheck } from "@fortawesome/free-solid-svg-icons";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import "@splidejs/react-splide/css";
import ReservationModal from "./ReservationModal.jsx";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { SERVER_URL } from "../../services/api.js";

const roomFeatures = [
  "Baño privado",
  "Aire acondicionado",
  "Ventilador",
  "TV por cable",
  "Lencería incluida",
];

export default function RoomFeatureCard({ capacity = 2 }) {
  const [isReservationOpen, setIsReservationOpen] = useState(false);
  const { data: room, loading, error } = useGetFetch(
    `/habitaciones/capacidad/${capacity}`,
  );

  if (loading) {
    return (
      <div className="rooms-invalid-category" role="status" aria-live="polite">
        Buscando una habitación para {capacity} personas...
      </div>
    );
  }

  if (error || !room || Array.isArray(room)) {
    const message = error?.response?.status === 404
      ? `No hay una habitación registrada para ${capacity} personas.`
      : error?.response?.data?.message || "No se pudo cargar la habitación.";

    return (
      <div className="rooms-invalid-category" role="alert">
        <h2>Habitación no disponible</h2>
        <p>{message}</p>
      </div>
    );
  }

  const roomImages = [...(room.imagenes || [])].sort(
    (first, second) => Number(second.principal) - Number(first.principal),
  );
  const roomDetails = [
    { label: "Número de habitación", value: room.numero },
    { label: "Capacidad", value: `${room.capacidad} personas` },
    { label: "Piso", value: room.piso === 0 ? "Planta baja" : `Piso ${room.piso}` },
    {
      label: "Tarifa por persona",
      value: `€${Number(room.precio_por_persona).toFixed(2)}`,
    },
    {
      label: "Descripción",
      value: room.descripcion || "Sin descripción disponible.",
      isDescription: true,
    },
  ];

  return (
    <article className="room-feature-card">
      <div className="room-feature-image">
        {roomImages.length > 1 ? (
          <Splide
            className="room-feature-carousel"
            options={{
              type: "loop",
              perPage: 1,
              perMove: 1,
              arrows: true,
              pagination: true,
              keyboard: "focused",
              reducedMotion: { speed: 0 },
            }}
            aria-label={`Imágenes de la habitación ${room.numero}`}
          >
            {roomImages.map((image, index) => (
              <SplideSlide key={image.id || image.imagen}>
                <img
                  src={`${SERVER_URL}${image.imagen}`}
                  alt={`Habitación ${room.numero}, imagen ${index + 1}`}
                />
              </SplideSlide>
            ))}
          </Splide>
        ) : roomImages.length === 1 ? (
          <img
            src={`${SERVER_URL}${roomImages[0].imagen}`}
            alt={`Habitación ${room.numero}`}
          />
        ) : (
          <FontAwesomeIcon icon={faBed} aria-hidden="true" />
        )}
      </div>

      <div className="room-feature-content">
        <h2>Detalle de la habitación</h2>
        <dl className="room-metadata">
          {roomDetails.map(({ label, value, isDescription }) => (
            <div
              className={isDescription ? "room-metadata-description" : ""}
              key={label}
            >
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <h3 className="room-feature-subheading">Comodidades incluidas</h3>
        <ul className="room-feature-amenities">
          {roomFeatures.map((feature) => (
            <li key={feature}>
              <FontAwesomeIcon icon={faCheck} aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>

        <button
          className="room-feature-action"
          type="button"
          disabled={room.estatus === "inactiva"}
          title={room.estatus === "inactiva" ? "La habitación no está disponible para reserva." : undefined}
          onClick={() => setIsReservationOpen(true)}
        >
          {room.estatus === "inactiva" ? "No disponible" : "Solicitar Reserva"}
        </button>
      </div>
      <ReservationModal
        open={isReservationOpen}
        room={room}
        capacity={capacity}
        onClose={() => setIsReservationOpen(false)}
      />
    </article>
  );
}