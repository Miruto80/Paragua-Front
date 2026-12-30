import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faEnvelope } from "@fortawesome/free-solid-svg-icons";
import "../../assets/css/Login.css";
import "../../assets/css/Forgot.css";

export default function Forgot() {
  return (
    <main className="auth-wrapper forgot-wrapper">
      <section className="auth-card forgot-card" aria-labelledby="forgot-title">
        <div className="auth-badge">
          <FontAwesomeIcon icon={faEnvelope} />
        </div>

        <h1 id="forgot-title" className="auth-title forgot-title">
          ¿Olvidaste tu contraseña?
        </h1>
        <p className="forgot-description">
          Ingresa tu correo electrónico y te ayudaremos a recuperar el acceso a
          tu cuenta.
        </p>

        <label htmlFor="forgot-email" className="form-label auth-label">
          Correo electrónico
        </label>
        <input
          type="email"
          id="forgot-email"
          name="correo"
          className="form-control auth-input"
          placeholder="usuario@correo.com"
          autoComplete="email"
          required
        />

        <button type="button" className="btn btn-auth-pill forgot-continue">
          Continuar
        </button>

        <div className="forgot-divider" aria-hidden="true" />

        <Link to="/login" className="auth-link-muted forgot-back-login">
          <FontAwesomeIcon icon={faArrowLeft} />
          Volver al login
        </Link>
      </section>
    </main>
  );
}
