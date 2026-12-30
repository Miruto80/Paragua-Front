import hotelImage from "../../assets/img/Piscina3.webp";
import hotelImage2 from "../../assets/img/Entrada2.webp";
import hotelImage3 from "../../assets/img/Mesas.webp";
import hotelImage4 from "../../assets/img/01.webp";
import hotelImage5 from "../../assets/img/Playon2.webp";
import hotelImage6 from "../../assets/img/Pasillo.webp";
import "../../assets/css/Gallery.css";

const galleryImages = [
  { id: "pool", caption: "Piscina del hotel", src: hotelImage },
  { id: "facade", caption: "Hotel La Paragua", src: hotelImage2 },
  { id: "outdoors", caption: "Áreas exteriores", src: hotelImage3 },
  { id: "water", caption: "Un descanso junto a la piscina", src: hotelImage4 },
  { id: "stay", caption: "Tu estadía en El Playón", src: hotelImage5 },
  { id: "hotel", caption: "Conoce nuestras instalaciones", src: hotelImage6 },
];

export default function Gallery() {
  return (
    <section className="hotel-gallery" aria-labelledby="hotel-gallery-title">
      <div className="hotel-gallery-container">
        <header className="hotel-gallery-heading">
          <span className="hotel-gallery-eyebrow">Galería</span>
          <h2 id="hotel-gallery-title">Conoce Hotel La Paragua</h2>
          <p>
            Un espacio para relajarte y disfrutar tu estadía en El Playón.
          </p>
        </header>

        <div className="hotel-gallery-grid">
          {galleryImages.map(({ id, caption, src }) => (
            <figure className={`hotel-gallery-item hotel-gallery-item--${id}`} key={id}>
              <img
                src={src}
                alt={caption} 
                loading="lazy"
              />
              <figcaption>{caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
