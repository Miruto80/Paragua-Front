import { useFormik } from "formik";
import { useState } from "react";
import * as Yup from "yup";
import { usePostFetch } from "../hooks/usePostFetch.jsx";
import { formatearTelefonoVenezolano } from "../utils/Telefono.js";

const guestSchema = Yup.object({
  nombres: Yup.string().trim().required("Ingresa tus nombres"),
  apellidos: Yup.string().trim().required("Ingresa tus apellidos"),
  documento: Yup.string()
    .matches(/^\d+$/, "El documento solo debe contener números")
    .required("Ingresa tu documento"),
  telefono: Yup.string()
    .matches(/^04\d{2}-\d{7}$/, "Usa el formato 04xx-xxxxxxx")
    .required("Ingresa tu teléfono"),
  email: Yup.string()
    .trim()
    .email("Ingresa un correo válido")
    .required("Ingresa tu correo electrónico"),
});

export default function GuestDataModal({ show, onConfirm }) {
  const { post, loading } = usePostFetch("/clientes/buscar-o-crear");
  const [submitError, setSubmitError] = useState("");
  const formik = useFormik({
    initialValues: {
      nombres: "",
      apellidos: "",
      documento: "",
      telefono: "",
      email: "",
    },
    validationSchema: guestSchema,
    onSubmit: async (values) => {
      setSubmitError("");
      try {
        const client = await post({
          nombres: values.nombres.trim(),
          apellidos: values.apellidos.trim(),
          cedula: values.documento.trim(),
          telefono: values.telefono.trim(),
          email: values.email.trim(),
        });
        onConfirm(client);
      } catch (error) {
        const messages = error?.response?.data?.errors
          ?.map(({ msg }) => msg)
          .filter(Boolean);
        setSubmitError(
          messages?.length
            ? messages.join(". ")
            : error?.response?.data?.message || "No se pudieron guardar tus datos. Intenta de nuevo.",
        );
      }
    },
  });

  if (!show) return null;

  const fieldError = (name) => formik.touched[name] && formik.errors[name];

  return (
    <div className="reservation-guest-overlay">
      <section
        className="reservation-guest-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reservation-guest-title"
      >
        <h2 id="reservation-guest-title">Completa tus datos de huésped</h2>
        <p>Necesitamos esta información para asociarla a tu reserva.</p>

        <form onSubmit={formik.handleSubmit} noValidate>
          {submitError && <p role="alert">{submitError}</p>}
          <label>
            Nombres
            <input
              name="nombres"
              value={formik.values.nombres}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              required
            />
            {fieldError("nombres") && <small role="alert">{fieldError("nombres")}</small>}
          </label>

          <label>
            Apellidos
            <input
              name="apellidos"
              value={formik.values.apellidos}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              required
            />
            {fieldError("apellidos") && <small role="alert">{fieldError("apellidos")}</small>}
          </label>

          <label>
            Documento
            <input
              name="documento"
              inputMode="numeric"
              value={formik.values.documento}
              onChange={(event) => formik.setFieldValue(
                "documento",
                event.target.value.replace(/\D/g, ""),
              )}
              onBlur={formik.handleBlur}
              required
            />
            {fieldError("documento") && <small role="alert">{fieldError("documento")}</small>}
          </label>

          <label>
            Teléfono
            <input
              name="telefono"
              type="tel"
              inputMode="numeric"
              pattern="04[0-9]{2}-[0-9]{7}"
              maxLength={12}
              placeholder="0412-1234567"
              value={formik.values.telefono}
              onChange={(event) => formik.setFieldValue(
                "telefono",
                formatearTelefonoVenezolano(event.target.value),
              )}
              onBlur={formik.handleBlur}
              required
            />
            {fieldError("telefono") && <small role="alert">{fieldError("telefono")}</small>}
          </label>

          <label>
            Correo electrónico
            <input
              name="email"
              type="email"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              required
            />
            {fieldError("email") && <small role="alert">{fieldError("email")}</small>}
          </label>

          <button type="submit" disabled={loading || formik.isSubmitting}>
            {loading ? "Guardando..." : "Continuar al pago"}
          </button>
        </form>
      </section>
    </div>
  );
}
