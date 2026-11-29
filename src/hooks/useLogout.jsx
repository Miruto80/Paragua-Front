import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

export const useLogout = () => {
  const navigate = useNavigate();

  return () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("usuario");
    toast.success("Sesión cerrada correctamente");
    navigate("/login", { replace: true });
  };
};