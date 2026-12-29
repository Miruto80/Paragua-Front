import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faRoute,
  faClock,
  faArrowUpRightFromSquare,
} from "@fortawesome/free-solid-svg-icons";
import Image from "../../assets/img/Playon.webp";
import Image2 from "../../assets/img/cienaga1.webp";
import Image3 from "../../assets/img/malecon1.webp";
import "../../assets/css/AreasOfInterested.css";

const places = [
  {
    title: "Playa El Playón",
    sector: "Sector El Playón, Ocumare de la Costa",
    time: "3 min a pie",
    tag: "Sol y Arena",
    image: Image,
    description:
      "Mar abierto, alquiler de toldos, música y el mejor ambiente playero a pocas cuadras caminando desde el hotel.",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Playa+El+Playon+Ocumare+de+la+Costa",
  },
  {
    title: "Embarcadero hacia La Ciénaga y Cata",
    sector: "Muelle turístico de El Playón",
    time: "5 min en carro",
    tag: "Bahías y Lanchas",
    image: Image2,
    description:
      "Punto de salida de lanchas hacia aguas cristalinas en La Ciénaga, Bahía de Cata y las playas vecinas.",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Bahia+de+Cata+Ocumare+de+la+Costa",
  },
  {
    title: "Malecón y Zona Comercial",
    sector: "Avenida principal de El Playón",
    time: "A pocas cuadras",
    tag: "Gastronomía y Ambiente",
    image: Image3,
    description:
      "Restaurantes de pescado fresco, coctelería, panaderías, farmacias y vida nocturna del pueblo a tu alcance.",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Malecon+El+Playon+Ocumare+de+la+Costa",
  },
];

export default function AreasOfInterested() {
  return (
    <section className="nearby-section" aria-labelledby="nearby-heading">
      <div className="nearby-container">
        <header className="nearby-header">
          <div className="nearby-eyebrow">
            <span className="nearby-eyebrow-line" aria-hidden="true" />
            <span>ZONAS DE INTERÉS</span>
            <span className="nearby-eyebrow-line" aria-hidden="true" />
          </div>

          <h2 id="nearby-heading">
            Qué hacer y dónde ir en <span>El Playón</span>
          </h2>
          <p>
            Todo lo que buscas en Ocumare de la Costa queda cerca de{" "}
            <strong>La Nueva Paragua</strong>: playa, lanchas hacia las
            bahías y buen ambiente.
          </p>
        </header>

        <div className="nearby-destinations">
          {places.map(
            ({ title, sector, time, tag, image, description, mapsUrl }, index) => (
              <article className="nearby-destination" key={title}>
                <figure className="nearby-destination-image">
                  <img
                    src={image}
                    alt={`${title}, punto de interés cercano a La Nueva Paragua`}
                    loading="lazy"
                  />
                  <span className="nearby-tag-pill">{tag}</span>
                  <figcaption className="nearby-time-pill">
                    <FontAwesomeIcon icon={faClock} aria-hidden="true" />
                    <strong>{time}</strong>
                  </figcaption>
                </figure>

                <div className="nearby-destination-content">
                  <div className="nearby-step-row">
                    <span className="nearby-step-number">0{index + 1}</span>
                    <span className="nearby-spot-sector">
                      <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" />
                      {sector}
                    </span>
                  </div>

                  <h3>{title}</h3>
                  <p>{description}</p>

                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nearby-spot-btn"
                  >
                    <FontAwesomeIcon icon={faRoute} aria-hidden="true" />
                    <span>Cómo llegar en Google Maps</span>
                    <FontAwesomeIcon
                      icon={faArrowUpRightFromSquare}
                      className="nearby-btn-external"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </article>
            )
          )}
        </div>
      </div>
    </section>
  );
}