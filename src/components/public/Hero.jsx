import { Link } from 'react-router-dom';
import heroImg from '../../assets/img/herohotel.jpeg';
import '../../assets/css/Hero.css';

export default function Hero() {
  return (
    <section className="hero-section">
      <div className="hero-image-container">
        <img
          src={heroImg}
          alt="Instalaciones del Hotel La Paragua en Ocumare de la Costa"
          className="hero-img"
        />
        <div className="hero-gradient-overlay"></div>
      </div>

      <div className="hero-content-wrapper">
        <div className="hero-content">
          <span className="hero-subtitle">
            Hotel La Paragua • El Playón
          </span>

          <h1 className="hero-title">
            Tu estadía ideal <br />
            a minutos del <br />
            <span className="hero-highlight">
              mar en Ocumare
            </span>
          </h1>

          <p className="hero-description">
            Un espacio cómodo, fresco y accesible pensado para que vengas a
            disfrutar de la costa con quienes más quieres.
          </p>

          <div className="hero-actions">
            <Link to="/habitaciones" className="hero-cta-button">
              Ver habitaciones
            </Link>
          </div>
        </div>
      </div>

      <div className="hero-wave-divider" aria-hidden="true">
        <svg
          className="hero-wave hero-wave--far"
          viewBox="0 0 2880 120"
          preserveAspectRatio="none"
        >
          <path d="M0 64 C120 14 240 14 360 64 S600 114 720 64 S960 14 1080 64 S1320 114 1440 64 V120 H0 Z M1440 64 C1560 14 1680 14 1800 64 S2040 114 2160 64 S2400 14 2520 64 S2760 114 2880 64 V120 H1440 Z" />
        </svg>
        <svg
          className="hero-wave hero-wave--near"
          viewBox="0 0 2880 120"
          preserveAspectRatio="none"
        >
          <path d="M0 88 C120 48 240 48 360 88 S600 128 720 88 S960 48 1080 88 S1320 128 1440 88 V120 H0 Z M1440 88 C1560 48 1680 48 1800 88 S2040 128 2160 88 S2400 48 2520 88 S2760 128 2880 88 V120 H1440 Z" />
        </svg>
      </div>
    </section>
  );
}