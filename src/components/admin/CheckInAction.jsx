import { useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import RentalModal from "./RentalModal.jsx";
import "../../assets/css/CheckInAction.css";

export default function CheckInAction({ onSaved }) {
  const [showRentalModal, setShowRentalModal] = useState(false);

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
      {showRentalModal && createPortal(
        <RentalModal
          show
          onClose={() => setShowRentalModal(false)}
          onSaved={onSaved}
        />,
        document.body,
      )}
    </>
  );
}
