import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Navbar from "../components/layout/Navbar.jsx";
import Footer from "../components/layout/Footer.jsx";
import FadeWrapper from "../components/animations/FadeWrapper.jsx";
import Home from "../pages/public/Home.jsx";
import Login from "../pages/public/Login.jsx";
import Forgot from "../pages/public/Forgot.jsx";
import Rooms from "../pages/public/Rooms.jsx";
import RoomDetail from "../pages/public/RoomDetail.jsx";
import ReservationCheckout from "../pages/public/ReservationCheckout.jsx";
import ScrollToTop from "../components/ScrollToTop.jsx";
import AdminRoutes from "./AdminRoutes.jsx";
import FloatingWs from "../components/public/FloatingWs.jsx";
import RoomSelection from "../pages/public/RoomSelection.jsx";
import MyReservations from "../pages/public/MyReservations.jsx";
import NotFound from "../pages/public/NotFound.jsx";

function AppRoutes() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <>
      <ScrollToTop />

      {!isAdminRoute && <Navbar />}

      <AnimatePresence mode="wait" initial={false}>
        <FadeWrapper key={location.pathname}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route path="/habitaciones" element={<Rooms />} />
            <Route path="/habitaciones/:capacity" element={<RoomDetail />} />
            <Route path="/reserva/checkout" element={<ReservationCheckout />} />
            <Route path="/reserva/habitaciones" element={<RoomSelection />} />
            <Route path="/mis-reservas" element={<MyReservations />} />

            <Route
              path="/admin/*"
              element={
                <AdminRoutes />
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </FadeWrapper>
      </AnimatePresence>

      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <FloatingWs />}
    </>
  );
}

export default AppRoutes;