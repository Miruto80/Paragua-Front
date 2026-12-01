import logoParagua from "../../assets/img/logo.webp";
import "../../assets/css/Loader.css";

export default function Loader() {
  return (
    <div className="paragua-loader" role="status" aria-live="polite">
      <div className="paragua-loader__content">
        <div className="paragua-loader__mark">
          <img src={logoParagua} alt="" className="paragua-loader__logo" />
          <span className="paragua-loader__spinner" aria-hidden="true" />
        </div>
        <p className="paragua-loader__label">Cargando...</p>
      </div>
    </div>
  );
}