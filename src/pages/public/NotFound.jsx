import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCompass, faHouse } from "@fortawesome/free-solid-svg-icons";
import "../../assets/css/Login.css";
import "../../assets/css/NotFound.css";

export default function NotFound() {
  let homePath = "/";
  const usuarioRaw = localStorage.getItem("usuario");

  if (usuarioRaw) {
    try {
      const usuario = JSON.parse(usuarioRaw);
      if (["admin", "recepcionista"].includes(usuario?.rol)) {
        homePath = "/admin/";
      }
    } catch (error) {
      console.error("No se pudo leer el usuario guardado para la página 404.", error);
    }
  }

  return (
    <main className="auth-wrapper not-found-wrapper">
      <section
        className="auth-card not-found-card"
        aria-labelledby="not-found-title"
      >
        <div className="auth-badge">
          <FontAwesomeIcon icon={faCompass} />
        </div>

        <p className="not-found-code">404</p>
        <h1 id="not-found-title" className="auth-title">
          Página no encontrada
        </h1>
        <p className="not-found-description">
          Lo sentimos, no encontramos la página que estás buscando.
        </p>
        <Link className="btn btn-auth-pill not-found-action" to={homePath}>
          <FontAwesomeIcon icon={faHouse} />
          Volver al inicio
        </Link>
      </section>
    </main>
  );
}
