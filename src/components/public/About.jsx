import React from "react";
import { Link } from "react-router-dom";
import aboutImg from "../../assets/img/Mesas.webp";
import aboutImg2 from "../../assets/img/Pasillo.webp";
import aboutImg3 from "../../assets/img/02.webp";
import "../../assets/css/About.css";

export default function About() {
  return (
    <section className="about-section" aria-labelledby="about-heading">
      <div className="about-container">

        {/* Imagen y elementos decorativos */}
        <div className="about-visual">
          <div className="about-image-stack" aria-label="Fotografías de La Nueva Paragua">
            <img
              src={aboutImg}
              alt="Piscina y áreas comunes de La Nueva Paragua"
              className="about-image about-image-back"
            />
            <img
              src={aboutImg2}
              alt="Habitaciones y ambiente de La Nueva Paragua"
              className="about-image about-image-middle"
            />
            <img
              src={aboutImg3}
              alt="Espacios de descanso en La Nueva Paragua"
              className="about-image about-image-front"
            />
          </div>

          <div className="about-floating-card">
            <span className="about-floating-number">20%</span>
            <div>
              <strong>Reserva fácil</strong>
              <span>Abona solo el 20%</span>
            </div>
          </div>

          <div className="about-decoration-circle"></div>
        </div>

        {/* Contenido */}
        <div className="about-content">

          <div className="about-eyebrow">
            <span className="about-eyebrow-line"></span>
            <span>BIENVENIDOS A LA NUEVA PARAGUA</span>
          </div>

          <h2 id="about-heading">
            El lugar donde tus vacaciones
            <span> saben a mar.</span>
          </h2>

          <p className="about-intro">
            Hay lugares que simplemente visitas y otros en los que
            te sientes de vacaciones desde el primer momento.
          </p>

          <p className="about-text">
            En <strong>La Nueva Paragua</strong> creemos que unas
            buenas vacaciones empiezan por sentirte bien atendido.
            Nuestro equipo trabaja cada día para ofrecerte un ambiente
            limpio, ordenado y tranquilo donde solo tengas que
            preocuparte por disfrutar tu viaje.
          </p>

          <p className="about-text">
            Somos el punto de partida perfecto para recorrer las
            hermosas bahías, tomar una lancha hacia
            <strong> La Ciénaga o Cata</strong> y regresar al final
            de la tarde a descansar en un lugar seguro, con atención
            directa en recepción.
          </p>

          {/* Información del hotel */}
          <div className="about-info">
            <div className="about-info-item">
              <span className="about-info-icon">◷</span>
              <div>
                <span>CHECK-IN</span>
                <strong>3:00 PM</strong>
              </div>
            </div>

            <div className="about-info-divider"></div>

            <div className="about-info-item">
              <span className="about-info-icon">◷</span>
              <div>
                <span>CHECK-OUT</span>
                <strong>1:00 PM</strong>
              </div>
            </div>

            <div className="about-info-divider"></div>

            <div className="about-info-item">
              <span className="about-info-icon">♡</span>
              <div>
                <span>ATENCIÓN</span>
                <strong>En recepción</strong>
              </div>
            </div>
          </div>

          {/* Acción */}
          <div className="about-actions">
            <Link to="/habitaciones" className="about-btn">
              Explorar habitaciones
              <span>→</span>
            </Link>

            <span className="about-action-note">
              Tu próxima escapada comienza aquí
            </span>
          </div>

        </div>
      </div>

      {/* Detalle inferior */}
      <div className="about-bottom-decoration">
        <span>☀</span>
        <span>MAR · DESCANSO · EXPERIENCIAS</span>
        <span>☀</span>
      </div>
    </section>
  );
}