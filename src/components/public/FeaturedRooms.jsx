import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUsers,
  faSnowflake,
  faWifi,
  faTv,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import "@splidejs/react-splide/css";
import { roomCategories } from "../../data/roomCategories.js";
import defaultRoomImage from "../../assets/img/01.jpg";
import "../../assets/css/FeaturedRooms.css";

const featuredCategories = [2, 4, 6, 7];

const roomDescriptions = {
  2: "Ideal para parejas que buscan comodidad, privacidad y descanso tras un día de playa.",
  4: "Perfecta para familias pequeñas o grupos de amigos que vienen a disfrutar El Playón.",
  6: "Amplia y fresca para compartir en grupo sin perder comodidad al volver de las bahías.",
  7: "Nuestra opción más espaciosa para grupos grandes y escapadas de fin de semana.",
};

export default function FeaturedRooms() {
  const featuredRooms = roomCategories.filter(({ capacity }) =>
    featuredCategories.includes(capacity)
  );

  return (
    <section className="featured-rooms-section" aria-labelledby="featured-rooms-title">
      <div className="featured-rooms-container">
        <header className="featured-rooms-heading">
          <div className="featured-rooms-eyebrow">
            <span className="featured-rooms-eyebrow-line" aria-hidden="true" />
            <span>OPCIONES PARA CADA VIAJE</span>
            <span className="featured-rooms-eyebrow-line" aria-hidden="true" />
          </div>

          <h2 id="featured-rooms-title">
            Habitaciones <span>destacadas</span>
          </h2>
          <p>
            Espacios frescos, limpios y equipados para recargar energías en
            La Nueva Paragua.
          </p>
        </header>

        <div className="featured-rooms-slider-shell">
          <Splide
            className="featured-rooms-carousel"
            options={{
              type: "loop",
              perPage: 3,
              perMove: 1,
              gap: "1.5rem",
              pagination: true,
              arrows: true,
              autoplay: true,
              interval: 5000,
              pauseOnHover: true,
              breakpoints: {
                1024: { perPage: 2, gap: "1.25rem" },
                640: { perPage: 1, gap: "0.85rem" },
              },
            }}
            aria-label="Habitaciones destacadas"
          >
            {featuredRooms.map(({ capacity, image, img }) => {
              const photoSrc = image || img || defaultRoomImage;

              return (
                <SplideSlide key={capacity}>
                  <article className="featured-room-card">
                    <Link
                      className="featured-room-image-link"
                      to={`/habitaciones/${capacity}`}
                      aria-label={`Ver habitación para ${capacity} personas`}
                    >
                      <img
                        src={photoSrc}
                        alt={`Habitación para ${capacity} personas en La Nueva Paragua`}
                      />
                      <span className="featured-room-capacity">
                        <FontAwesomeIcon icon={faUsers} aria-hidden="true" />
                        <span>{capacity} pers.</span>
                      </span>
                    </Link>

                    <div className="featured-room-content">
                      <div className="featured-room-header">
                        <h3>Habitación para {capacity}</h3>
                        <span className="featured-room-badge">20% abono</span>
                      </div>

                      <p>
                        {roomDescriptions[capacity] ||
                          "Espacio cómodo y funcional para disfrutar tu estadía en El Playón."}
                      </p>

                      <ul className="featured-room-amenities" aria-label="Comodidades">
                        <li>
                          <FontAwesomeIcon icon={faSnowflake} aria-hidden="true" />
                          <span>A/C</span>
                        </li>
                        <li>
                          <FontAwesomeIcon icon={faWifi} aria-hidden="true" />
                          <span>Wi-Fi</span>
                        </li>
                        <li>
                          <FontAwesomeIcon icon={faTv} aria-hidden="true" />
                          <span>TV Cable</span>
                        </li>
                      </ul>

                      <div className="featured-room-footer">
                        <Link
                          className="featured-room-link"
                          to={`/habitaciones/${capacity}`}
                        >
                          <span>Ver detalles</span>
                          <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </SplideSlide>
              );
            })}
          </Splide>
        </div>

        <div className="featured-rooms-bottom">
          <Link to="/habitaciones" className="featured-rooms-all-btn">
            Ver todas las categorías de habitaciones
            <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}