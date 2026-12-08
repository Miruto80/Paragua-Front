import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBolt,
  faWifi,
  faPaw,
  faSnowflake,
  faDroplet,
  faCar,
  faUsers,
  faUmbrellaBeach
} from '@fortawesome/free-solid-svg-icons';
import '../../assets/css/Features.css';

const features = [
  {
    icon: faBolt,
    tag: 'Respaldo 24/7',
    accent: 'terracotta',
    title: 'Planta eléctrica',
    description: 'Respaldo energético continuo para garantizar tu comodidad y descanso durante toda tu estadía.'
  },
  {
    icon: faDroplet,
    tag: 'Servicio continuo',
    accent: 'turquoise',
    title: 'Agua garantizada',
    description: 'Sistema propio de almacenamiento para asegurar el suministro en nuestras 60 habitaciones.'
  },
  {
    icon: faSnowflake,
    tag: 'Confort total',
    accent: 'turquoise',
    title: 'Habitaciones equipadas',
    description: 'Aire acondicionado, ventilador, TV por cable, baño privado y lencería incluida en cada cuarto.'
  },
  {
    icon: faUsers,
    tag: 'Desde €10 / pers.',
    accent: 'terracotta',
    title: 'Familias y grupos',
    description: 'Capacidad de 2 a 7 personas con distribución flexible ideal para viajes en grupo.'
  },
  {
    icon: faWifi,
    tag: 'Conectividad',
    accent: 'turquoise',
    title: 'Conexión Wi-Fi',
    description: 'Internet inalámbrico disponible en nuestras instalaciones para mantenerte siempre conectado.'
  },
  {
    icon: faCar,
    tag: 'Seguridad',
    accent: 'terracotta',
    title: 'Estacionamiento',
    description: 'Espacio privado y seguro para resguardar tu vehículo mientras disfrutas de la costa.'
  },
  {
    icon: faPaw,
    tag: 'Mascotas bienvenidas',
    accent: 'terracotta',
    title: 'Pet Friendly',
    description: 'Tus mascotas son parte de la familia y pueden acompañarte en tus vacaciones.'
  },
  {
    icon: faUmbrellaBeach,
    tag: 'Ubicación clave',
    accent: 'turquoise',
    title: 'A minutos de la playa',
    description: 'En El Playón, con acceso rápido al mar, zona comercial y embarcadero hacia Cata y La Ciénaga.'
  }
];

export default function Features() {
  return (
    <section className="hero-features-section" aria-labelledby="features-heading">
      <div className="features-header">
        <h2 id="features-heading" className="features-eyebrow">
          Comodidades y Servicios
        </h2>
      </div>

      <div className="hero-features-grid">
        {features.map((feature) => (
          <article
            className={`feature-card feature-card--${feature.accent}`}
            key={feature.title}
          >
            <div className="feature-card-top">
              <div className="feature-icon">
                <FontAwesomeIcon icon={feature.icon} />
              </div>
              <span className="feature-tag">{feature.tag}</span>
            </div>

            <h3 className="feature-title">{feature.title}</h3>
            <p className="feature-desc">{feature.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}