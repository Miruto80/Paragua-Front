import hotelImage from "../../assets/img/Piscina3.webp";
import hotelImage2 from "../../assets/img/Entrada2.webp";
import hotelImage3 from "../../assets/img/Mesas.webp";
import hotelImage4 from "../../assets/img/01.webp";
import hotelImage5 from "../../assets/img/Playon2.webp";
import hotelImage6 from "../../assets/img/Pasillo.webp";
import "../../assets/css/Gallery.css";

const galleryImages = [
  { id: "pool", tone: "teal", caption: "Piscina del hotel", src: hotelImage },
  { id: "facade", tone: "terracotta", caption: "El Hotel La Nueva Paragua", src: hotelImage2 },
  { id: "outdoors", tone: "sand", caption: "Áreas exteriores", src: hotelImage3 },
  { id: "water", tone: "teal", caption: "Un descanso junto a la piscina", src: hotelImage4 },
  { id: "stay", tone: "terracotta", caption: "Tu estadía en El Playón", src: hotelImage5 },
  { id: "hotel", tone: "sand", caption: "Conoce nuestras instalaciones", src: hotelImage6 },
];

export default function Gallery() {
  return (
    <section className="hotel-gallery" aria-labelledby="hotel-gallery-title">
      <div className="hotel-gallery-backdrop" aria-hidden="true" />

      <div className="hotel-gallery-container">
        <header className="hotel-gallery-heading">
          <h2 id="hotel-gallery-title">Conoce El Hotel La Nueva Paragua</h2>
        </header>

        <div className="hotel-gallery-grid">
          {galleryImages.map(({ id, tone, caption, src }) => (
            <figure
              className={`hotel-gallery-item hotel-gallery-item--${id} hotel-gallery-item--tone-${tone}`}
              key={id}
            >
              <img src={src} alt={caption} loading="lazy" />
              <figcaption>{caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}