import { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar, faXmark } from "@fortawesome/free-solid-svg-icons";
import { usePostFetch } from "../../hooks/usePostFetch.jsx";
import { usePutFetch } from "../../hooks/usePutFetch.jsx";
import ImageUploaderMultiple from "../ImageUploaderMultiple.jsx";
import api, { SERVER_URL } from "../../services/api.js";
import "../../assets/css/RoomModal.css";

const emptyForm = {
  numero: "",
  piso: "1",
  capacidad: "2",
  precio_por_persona: "",
  descripcion: "",
  estatus: "activa",
};

function getErrorMessage(error) {
  const response = error?.response?.data;
  const validationErrors = response?.errors
    ?.map(({ msg }) => msg)
    .filter(Boolean);

  if (validationErrors?.length) return validationErrors.join(". ");
  return response?.message || "Error en la operación.";
}

export default function RoomModal({ show, onClose, onSaved, room = null }) {
  const {
    post,
    loading: creating,
    error: createError,
  } = usePostFetch("/habitaciones");
  const {
    put,
    loading: updating,
    error: updateError,
  } = usePutFetch("/habitaciones");
  const [form, setForm] = useState(() => {
    if (!room) return emptyForm;
    return {
      numero: room.numero ?? "",
      piso: String(room.piso),
      capacidad: String(room.capacidad),
      precio_por_persona: String(room.precio_por_persona),
      descripcion: room.descripcion ?? "",
      estatus: room.estatus ?? "activa",
    };
  });
  const [images, setImages] = useState([]);
  const [roomImages, setRoomImages] = useState(() => room?.imagenes || []);
  const [imageActionLoading, setImageActionLoading] = useState(false);
  const [imageActionError, setImageActionError] = useState("");
  const [step, setStep] = useState(1);
  const formRef = useRef(null);

  if (!show) return null;

  const submitting = creating || updating;
  const error = createError || updateError;
  const imageActionDisabled = submitting || imageActionLoading;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((currentForm) => ({
      ...currentForm,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageAction = async (imageId, action) => {
    setImageActionLoading(true);
    setImageActionError("");
    try {
      const response = action === "principal"
        ? await api.patch(`/habitaciones/${room.id}/imagenes/${imageId}/principal`)
        : await api.delete(`/habitaciones/${room.id}/imagenes/${imageId}`);
      setRoomImages(response.data.imagenes || []);
      await onSaved?.();
    } catch (actionError) {
      setImageActionError(getErrorMessage(actionError));
    } finally {
      setImageActionLoading(false);
    }
  };

  const handleDeleteImage = (imageId) => {
    if (window.confirm("¿Estás seguro de que deseas eliminar esta foto?")) {
      handleImageAction(imageId, "delete");
    }
  };

  const handleNextStep = () => {
    if (formRef.current?.reportValidity()) {
      setStep(2);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step !== 2) return;

    const payload = new FormData();
    Object.entries({
      ...form,
      piso: Number(form.piso),
      capacidad: Number(form.capacidad),
      precio_por_persona: Number(form.precio_por_persona),
    }).forEach(([key, value]) => payload.append(key, value));
    images.forEach((image) => payload.append("imagenes", image));

    try {
      if (room?.id) {
        await put(room.id, payload);
      } else {
        await post(payload);
      }
      onSaved?.();
      onClose();
    } catch {
      // The request hooks retain the error for display in the form.
    }
  };

  return (
    <div
      className="modal fade show d-block"
      style={{ background: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
    >
      <div className="modal-dialog room-modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg modal-fullscreen-sm-down">
        <div className="modal-content">
          <form className="room-modal-form" ref={formRef} onSubmit={handleSubmit}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title fs-5" id="room-modal-title">
                  {room ? "Editar habitación" : "Registrar habitación"}
                </h2>
                <small className="text-muted">
                  Paso {step} de 2: {step === 1 ? "Datos" : "Fotos"}
                </small>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Cerrar"
                onClick={onClose}
              />
            </div>

            <div className="modal-body">
              <div className="d-flex align-items-center gap-2 mb-4" aria-label={`Paso ${step} de 2`}>
                <span className={`badge rounded-pill ${step === 1 ? "bg-dark" : "bg-secondary"}`}>
                  1. Datos
                </span>
                <div className="flex-grow-1 border-top" />
                <span className={`badge rounded-pill ${step === 2 ? "bg-dark" : "bg-secondary"}`}>
                  2. Fotos
                </span>
              </div>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {getErrorMessage(error)}
                </div>
              )}

              <fieldset
                disabled={step !== 1}
                className={`row g-3 ${step === 1 ? "" : "d-none"}`}
              >
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="room-number">
                      Número
                    </label>
                    <input
                      id="room-number"
                      name="numero"
                      className="form-control"
                      value={form.numero}
                      onChange={handleChange}
                      maxLength={20}
                      required
                    />
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="room-floor">
                      Piso
                    </label>
                    <select
                      id="room-floor"
                      name="piso"
                      className="form-select"
                      value={form.piso}
                      onChange={handleChange}
                      required
                    >
                      <option value="0">PB</option>
                      <option value="1">Piso 1</option>
                    </select>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="room-capacity">
                      Capacidad
                    </label>
                    <select
                      id="room-capacity"
                      name="capacidad"
                      className="form-select"
                      value={form.capacidad}
                      onChange={handleChange}
                      required
                    >
                      {[2, 3, 4, 5, 6, 7].map((capacity) => (
                        <option key={capacity} value={capacity}>
                          {capacity} personas
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="room-price">
                      Precio por persona
                    </label>
                    <input
                      id="room-price"
                      name="precio_por_persona"
                      className="form-control"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.precio_por_persona}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="room-status">
                      Estatus
                    </label>
                    <select
                      id="room-status"
                      name="estatus"
                      className="form-select"
                      value={form.estatus}
                      onChange={handleChange}
                    >
                      <option value="activa">Activa</option>
                      <option value="inactiva">Inactiva</option>
                      <option value="limpieza">En limpieza</option>
                      <option value="ocupada">Ocupada</option>
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label" htmlFor="room-description">
                      Descripción
                    </label>
                    <textarea
                      id="room-description"
                      name="descripcion"
                      className="form-control"
                      rows="3"
                      value={form.descripcion}
                      onChange={handleChange}
                    />
                  </div>
              </fieldset>

              <div className={step === 2 ? "" : "d-none"}>
                  <label className="form-label">
                    {room ? "Fotos actuales" : "Fotos de la habitación"}
                  </label>
                  {roomImages.length > 0 && (
                    <div className="d-flex flex-wrap gap-3 mb-3">
                      {roomImages.map((image, index) => (
                        <div
                          className="text-center"
                          key={image.id}
                          style={{ width: 128 }}
                        >
                          <div
                            className="position-relative d-inline-block"
                            style={{ width: 88, height: 88 }}
                          >
                            <img
                              src={`${SERVER_URL}${image.imagen}`}
                              alt={`Habitación ${room.numero}, foto ${index + 1}`}
                              className="img-thumbnail w-100 h-100"
                              style={{ objectFit: "cover" }}
                            />
                            <button
                              type="button"
                              className="btn btn-danger btn-sm rounded-circle position-absolute"
                              style={{
                                top: 5,
                                right: 5,
                                zIndex: 1,
                                width: 26,
                                height: 26,
                                padding: 0,
                                border: "2px solid #fff",
                                boxShadow: "0 1px 4px rgba(0, 0, 0, 0.35)",
                              }}
                              disabled={imageActionDisabled}
                              onClick={() => handleDeleteImage(image.id)}
                              aria-label={`Eliminar foto ${index + 1}`}
                              title="Eliminar foto"
                            >
                              <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm rounded-circle position-absolute ${
                                image.principal ? "btn-warning" : "btn-light border"
                              }`}
                              style={{
                                top: 5,
                                left: 5,
                                zIndex: 1,
                                width: 26,
                                height: 26,
                                padding: 0,
                                border: "2px solid #fff",
                                boxShadow: "0 1px 4px rgba(0, 0, 0, 0.35)",
                              }}
                              disabled={imageActionDisabled || image.principal}
                              onClick={() => handleImageAction(image.id, "principal")}
                              aria-label={
                                image.principal
                                  ? `Foto ${index + 1} es la principal`
                                  : `Marcar foto ${index + 1} como principal`
                              }
                              title={image.principal ? "Imagen principal" : "Hacer principal"}
                            >
                              <FontAwesomeIcon icon={faStar} aria-hidden="true" />
                            </button>
                          </div>
                          {image.principal && (
                            <small className="d-block text-success mt-1">
                              Principal
                            </small>
                          )}
                        </div>
                      ))}
                  </div>
                  )}
                  {imageActionError && (
                    <div className="alert alert-danger" role="alert">
                      {imageActionError}
                    </div>
                  )}
                  <ImageUploaderMultiple
                    itemLabel="la habitación"
                    showPrimaryLabel={!room}
                    onImagesSelected={setImages}
                  />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancelar
              </button>
              {step === 1 ? (
                <button
                  type="button"
                  className="btn btn-dark"
                  disabled={imageActionDisabled}
                  onClick={handleNextStep}
                >
                  Siguiente
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={imageActionDisabled}
                    onClick={() => setStep(1)}
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="btn btn-dark"
                    disabled={imageActionDisabled}
                  >
                    {submitting ? "Guardando..." : "Guardar"}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
