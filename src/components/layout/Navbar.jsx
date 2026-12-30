import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightFromBracket, faUser } from "@fortawesome/free-solid-svg-icons";
import { useLogout } from "../../hooks/useLogout.jsx";
import "../../assets/css/Navbar.css";
import logoParagua from "../../assets/img/hotel/iso.webp";

const links = [
  { label: "Inicio", href: "/" },
  { label: "Habitaciones", href: "/habitaciones" },
];

export default function Navbar() {
  const logout = useLogout();
  const [isScrolled, setIsScrolled] = useState(false);

  const hasSession = Boolean(
    localStorage.getItem("accessToken") && localStorage.getItem("usuario")
  );

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleMenuClose = () => {
    const menu = document.getElementById("paraguaNavbar");
    if (menu && menu.classList.contains("show")) {
      menu.classList.remove("show");
    }
  };

  return (
    <nav
      className={`navbar navbar-expand-lg sticky-top paragua-navbar${
        isScrolled ? " is-scrolled" : ""
      }`}
    >
      <div className="container">
        <div className="paragua-navbar-shell">
          <Link
            className="navbar-brand paragua-brand"
            to="/"
            aria-label="La Nueva Paragua, inicio"
            onClick={handleMenuClose}
          >
            <img className="paragua-logo" src={logoParagua} alt="La Nueva Paragua" />
          </Link>

          <button
            className="navbar-toggler paragua-navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#paraguaNavbar"
            aria-controls="paraguaNavbar"
            aria-expanded="false"
            aria-label="Abrir menú de navegación"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className="collapse navbar-collapse paragua-navbar-collapse" id="paraguaNavbar">
            <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-end w-100 gap-2">
              <ul className="navbar-nav d-flex align-items-lg-center">
                {links.map(({ label, href }) => (
                  <li className="nav-item" key={label}>
                    <NavLink
                      className="nav-link paragua-nav-link"
                      to={href}
                      end={href === "/"}
                      onClick={handleMenuClose}
                    >
                      {label}
                    </NavLink>
                  </li>
                ))}
                {hasSession ? (
                  <>
                    <li className="nav-item">
                      <NavLink
                        className="nav-link paragua-nav-link"
                        to="/mis-reservas"
                        onClick={handleMenuClose}
                      >
                        Mis reservas
                      </NavLink>
                    </li>
                    <li className="nav-item">
                      <button
                        type="button"
                        className="paragua-login-btn ms-lg-2"
                        onClick={() => {
                          handleMenuClose();
                          logout();
                        }}
                      >
                        <FontAwesomeIcon icon={faRightFromBracket} />
                        <span>Cerrar sesión</span>
                      </button>
                    </li>
                  </>
                ) : (
                  <li className="nav-item">
                    <Link
                      className="paragua-login-btn ms-lg-2"
                      to="/login"
                      onClick={handleMenuClose}
                    >
                      <FontAwesomeIcon icon={faUser} />
                      <span>Login</span>
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}