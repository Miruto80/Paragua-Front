import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers, faBed } from "@fortawesome/free-solid-svg-icons";
import { roomCategories } from "../../data/roomCategories.js";
import "../../assets/css/Rooms.css";

export default function Rooms() {
  return (
    <main className="rooms-page">
      <section className="rooms-content container-fluid" aria-labelledby="rooms-categories-title">
        <div className="rooms-page-panel card border-0 shadow-sm p-4 p-md-5">
          <header className="rooms-page-heading">
            <h1 id="rooms-categories-title"><FontAwesomeIcon icon={faBed} />Habitaciones</h1>
            <p>Selecciona una categoría para abrir sus detalles.</p>
          </header>

          <div className="rooms-categories row row-cols-2 row-cols-xl-3 g-3 g-md-4">
            {roomCategories.map(({ capacity }) => (
              <div className="col" key={capacity}>
                <Link
                  className="rooms-category"
                  to={`/habitaciones/${capacity}`}
                >
                  <span className="rooms-category-image" aria-hidden="true">
                    <FontAwesomeIcon icon={faUsers} />
                  </span>
                  <span className="rooms-category-info">
                    <span className="rooms-category-capacity">{capacity} personas</span>
                    <span className="rooms-category-action">Ver características</span>
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
