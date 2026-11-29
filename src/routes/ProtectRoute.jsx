import { Navigate } from "react-router-dom";

export default function ProtectRoute({ children, rolPermitido }) {
  const usuarioRaw = localStorage.getItem("usuario");
  const token = localStorage.getItem("accessToken");

  if (!token || !usuarioRaw) {
    return <Navigate to="/login" replace />;
  }

  let usuario;
  try {
    usuario = JSON.parse(usuarioRaw);
  } catch {
    return <Navigate to="/login" replace />;
  }

  const rolesPermitidos = Array.isArray(rolPermitido)
    ? rolPermitido
    : [rolPermitido];
  if (rolPermitido && !rolesPermitidos.includes(usuario.rol)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
