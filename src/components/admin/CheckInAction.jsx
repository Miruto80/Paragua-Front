import { useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import RentalModal from "./RentalModal.jsx";
import "../../assets/css/CheckInAction.css";

export default function CheckInAction({
  onSaved,
  initialReservationId,
  onClose,
}) {
  const [showRentalModal, setShowRentalModal] = useState(false);
  const isRentalModalOpen = showRentalModal || Boolean(initialReservationId);

  const handleClose = () => {
    setShowRentalModal(false);
    onClose?.();
  };

  return (
    <>
      <button
        type="button"
        className="check-in-action-button"
        onClick={() => setShowRentalModal(true)}
      >
        <FontAwesomeIcon icon={faPlus} />
        Nuevo check-in
      </button>
      {isRentalModalOpen && createPortal(
        <RentalModal
          show
          onClose={handleClose}
          onSaved={onSaved}
          initialReservationId={initialReservationId}
          key={initialReservationId || "manual"}
        />,
        document.body,
      )}
    </>
  );
}
