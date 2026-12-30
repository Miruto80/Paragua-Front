import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { useGetFetch } from "../../hooks/useGetFetch.jsx";
import { usePostFetch } from "../../hooks/usePostFetch.jsx";
import { obtenerTasaEuro } from "../../utils/Tasa.js";
import "../../assets/css/RentalModal.css";

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateValue, days) {
  const date = new Date(`${dateValue}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function getNightCount(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const [inYear, inMonth, inDay] = checkIn.split("-").map(Number);
  const [outYear, outMonth, outDay] = checkOut.split("-").map(Number);
  const start = Date.UTC(inYear, inMonth - 1, inDay);
  const end = Date.UTC(outYear, outMonth - 1, outDay);
  return Math.max(0, (end - start) / 86400000);
}

function createRoomRow(id) {
  return {
    id,
    habitacion_id: "",
    numero: "",
    capacidad: "",
    cantidad_personas: "1",
    precio_por_persona: "",
  };
}

function formatCurrency(value) {
  return Number(value).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatReservationDate(value) {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

function getErrorMessage(error) {
  const response = error?.response?.data;
  const validationErrors = response?.errors
    ?.map(({ msg }) => msg)
    .filter(Boolean);

  if (validationErrors?.length) return validationErrors.join(". ");
  return response?.message || "No se pudo completar la operación.";
}

function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function RentalModal({
  show,
  onClose,
  onSaved,
  initialReservationId,
}) {
  const [step, setStep] = useState(1);
  const stepContentRef = useRef(null);
  const [checkIn, setCheckIn] = useState(() => toDateInputValue(new Date()));
  const [checkOut, setCheckOut] = useState(() =>
    addDays(toDateInputValue(new Date()), 1),
  );
  const [reservationId, setReservationId] = useState(
    initialReservationId ? String(initialReservationId) : "",
  );
  const [reservationSearchTerm, setReservationSearchTerm] = useState(
    initialReservationId ? `Reserva #${initialReservationId}` : "",
  );
  const [registerPayment, setRegisterPayment] = useState(false);
  const [exchangeRateState, setExchangeRateState] = useState(null);
  const [clientLookupCedula, setClientLookupCedula] = useState("");
  const [conMascota, setConMascota] = useState(false);
  const [guest, setGuest] = useState({
    nombres: "",
    apellidos: "",
    cedula: "",
    telefono: "",
    nacionalidad: "",
    edad: "",
    estado_civil: "",
    ocupacion: "",
    procedencia: "",
    direccion: "",
    vehiculo_numero: "",
  });
  const [rooms, setRooms] = useState([createRoomRow(1)]);
  const [payments, setPayments] = useState([
  {
    id: 1,
    metodo_pago: "",
    monto: "",
    referencia: "",
  },
]);
  const [submitNotice, setSubmitNotice] = useState("");
  const [reservationLookupId, setReservationLookupId] = useState(
    initialReservationId ? String(initialReservationId) : "",
  );
  const {
    data: availableReservations,
    loading: availableReservationsLoading,
    error: availableReservationsError,
  } = useGetFetch("/reservas");
  const {
    data: reservationLookup,
    loading: reservationLoading,
    error: reservationError,
    refetch: refetchReservation,
  } = useGetFetch(
    reservationLookupId
      ? `/alquileres/reserva/${reservationLookupId}`
      : null,
  );
  const {
    data: clientLookup,
    loading: clientLoading,
    error: clientError,
    refetch: refetchClient,
  } = useGetFetch(
    clientLookupCedula
      ? `/clientes/cedula/${encodeURIComponent(clientLookupCedula)}`
      : null,
  );
  const reservationData =
    reservationLookupId === reservationId &&
    !reservationLoading &&
    !reservationError &&
    Number(reservationLookup?.reserva?.id) === Number(reservationLookupId)
      ? reservationLookup
      : null;
  const eligibleReservations = (Array.isArray(availableReservations)
    ? availableReservations
    : []
  ).filter((reservation) => (
    ["confirmada", "pendiente"].includes(reservation.estado) &&
    !reservation.alquiler
  ));
  const normalizedReservationSearch = normalizeSearchText(reservationSearchTerm);
  const matchingReservations = normalizedReservationSearch
    ? eligibleReservations.filter((reservation) => {
      const client = reservation.cliente;
      const searchableData = normalizeSearchText([
        reservation.id,
        client?.cedula,
        client?.nombres,
        client?.apellidos,
        `${client?.nombres || ""} ${client?.apellidos || ""}`,
      ].join(" "));
      return searchableData.includes(normalizedReservationSearch);
    }).slice(0, 8)
    : [];
  const confirmedPayments = (reservationData?.reserva?.pagos || [])
    .filter((paymentRecord) => (
      paymentRecord.estado === "confirmado" &&
      (paymentRecord.tipo === undefined || paymentRecord.tipo === "pago")
    ));
  const confirmedPaymentsByCurrency = confirmedPayments.reduce((totals, paymentRecord) => {
    totals[paymentRecord.moneda] = (totals[paymentRecord.moneda] || 0) +
      Number(paymentRecord.monto);
    return totals;
  }, {});
  const confirmedPaymentsInEuroCents = confirmedPayments.reduce((total, paymentRecord) => {
    const amount = Number(paymentRecord.monto);
    if (paymentRecord.moneda === "EUR") {
      return total + Math.round(amount * 100);
    }
    if (paymentRecord.moneda === "VES") {
      const rate = Number(paymentRecord.tasa_cambio);
      if (Number.isFinite(rate) && rate > 0) {
        return total + Math.round((amount / rate) * 100);
      }
    }
    return total;
  }, 0);
  const confirmedPaymentsHaveUnsupportedCurrency = confirmedPayments.some((paymentRecord) => (
    paymentRecord.moneda !== "EUR" &&
    !(paymentRecord.moneda === "VES" &&
      Number.isFinite(Number(paymentRecord.tasa_cambio)) &&
      Number(paymentRecord.tasa_cambio) > 0)
  ));
  const normalizedCedula = guest.cedula.trim();
  const searchedCedula = clientLookupCedula === normalizedCedula;
  const existingClient =
    searchedCedula &&
    !clientLoading &&
    !clientError &&
    clientLookup?.cedula?.trim() === normalizedCedula
      ? clientLookup
      : null;
  const clientNotFound =
    searchedCedula &&
    !clientLoading &&
    clientError?.response?.status === 404;
  const clientSearchReady = Boolean(existingClient || clientNotFound);
  const clientData = reservationData?.cliente || existingClient;
  const canEditGuestDetails = Boolean(reservationData || clientSearchReady);
  const stayCheckIn = reservationData?.fecha_entrada || checkIn;
  const stayCheckOut = reservationData?.fecha_salida || checkOut;
  const stayNights = getNightCount(stayCheckIn, stayCheckOut);
  const reservationRoom = reservationData?.habitaciones?.[0];
  const rentalRooms = reservationRoom
    ? [{
      ...createRoomRow(1),
      habitacion_id: String(reservationRoom.habitacion_id),
      numero: reservationRoom.numero || "",
      capacidad: String(reservationData.reserva.habitacion?.capacidad || ""),
      cantidad_personas: String(reservationRoom.cantidad_personas),
      precio_por_persona: String(reservationRoom.precio_por_persona),
    }]
    : rooms;
  const guestData = clientData
    ? {
      ...guest,
      nombres: clientData.nombres || "",
      apellidos: clientData.apellidos || "",
      cedula: clientData.cedula || "",
      telefono: clientData.telefono || "",
    }
    : guest;
  const hasPet = reservationData
    ? Boolean(reservationData.con_mascota)
    : conMascota;
  const roomsEndpoint =
    !reservationData &&
    stayCheckIn &&
    stayCheckOut &&
    stayNights > 0
      ? `/habitaciones/disponibles?fecha_entrada=${stayCheckIn}&fecha_salida=${stayCheckOut}`
      : null;
  const {
    data: availableRooms,
    loading: availableRoomsLoading,
    error: availableRoomsError,
  } = useGetFetch(roomsEndpoint);
  const {
    post: postRental,
    loading: submitting,
  } = usePostFetch("/alquileres");

  useEffect(() => {
    if (!registerPayment || exchangeRateState) {
      return undefined;
    }
    let active = true;
    obtenerTasaEuro().then((value) => {
      if (!active) return;
      const rate = Number(value);
      setExchangeRateState({
        rate: Number.isFinite(rate) && rate > 0 ? rate : null,
        error: Number.isFinite(rate) && rate > 0
          ? ""
          : "No se pudo obtener la tasa oficial del euro. Intenta de nuevo.",
      });
    }).catch(() => {
      if (active) {
        setExchangeRateState({
          rate: null,
          error: "No se pudo obtener la tasa oficial del euro. Intenta de nuevo.",
        });
      }
    });

    return () => {
      active = false;
    };
  }, [registerPayment, exchangeRateState]);
  const exchangeRate = exchangeRateState?.rate || null;
  const exchangeRateError = exchangeRateState?.error || "";
  const exchangeRateLoading = Boolean(registerPayment && !exchangeRateState);

  useEffect(() => {
    if (!show) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
    };
  }, [show, onClose, submitting]);

  if (!show) return null;

  const nights = stayNights;
  const total = reservationData
    ? Number(reservationData.monto_total)
    : rentalRooms.reduce(
      (sum, room) =>
        sum +
        Number(room.cantidad_personas || 0) *
          Number(room.precio_por_persona || 0) *
          nights,
      0,
    );
  const confirmedPaymentsInEuros = confirmedPaymentsInEuroCents / 100;
  const balanceBeforeCurrentPayment = Math.max(
    total - (reservationData ? confirmedPaymentsInEuros : 0),
    0,
  );
  const currentPaymentInEuros = payments.reduce(
  (total, paymentItem) => total + (Number(paymentItem.monto) || 0),
  0,
);

const pendingBalance = Math.max(
  balanceBeforeCurrentPayment -
    (registerPayment ? currentPaymentInEuros : 0),
  0,
);

const paymentAmountInBolivares = exchangeRate
  ? Number((currentPaymentInEuros * exchangeRate).toFixed(2))
  : null;

  const handleGuestChange = (event) => {
    const { name, value } = event.target;
    if (name === "cedula") {
      setClientLookupCedula("");
      setGuest((currentGuest) => ({
        ...currentGuest,
        cedula: value,
        nombres: "",
        apellidos: "",
        telefono: "",
      }));
    } else {
      setGuest((currentGuest) => ({ ...currentGuest, [name]: value }));
    }
    setSubmitNotice("");
  };

  const handleLookupClient = () => {
    const cedula = guest.cedula.trim();
    if (!cedula) {
      setSubmitNotice("Escribe primero la cédula del huésped.");
      return;
    }
    if (cedula === clientLookupCedula) {
      refetchClient();
      return;
    }
    setClientLookupCedula(cedula);
    setSubmitNotice("");
  };

  const handleRoomChange = (id, event) => {
    const { name, value } = event.target;
    if (name === "habitacion_id") {
      const selectedRoom = availableRooms?.find(
        (room) => String(room.id) === value,
      );
      setRooms((currentRooms) => currentRooms.map((room) => (
        room.id === id
          ? {
            ...room,
            habitacion_id: value,
            numero: selectedRoom?.numero || "",
            capacidad: selectedRoom ? String(selectedRoom.capacidad) : "",
            precio_por_persona: selectedRoom
              ? String(selectedRoom.precio_por_persona)
              : "",
          }
          : room
      )));
    } else {
      setRooms((currentRooms) =>
        currentRooms.map((room) =>
          room.id === id ? { ...room, [name]: value } : room,
        ),
      );
    }
    setSubmitNotice("");
  };

  const handleCheckInChange = (event) => {
    const nextCheckIn = event.target.value;
    setCheckIn(nextCheckIn);
    if (!nextCheckIn) {
      setSubmitNotice("");
      return;
    }
    if (nextCheckIn >= checkOut) setCheckOut(addDays(nextCheckIn, 1));
    setSubmitNotice("");
  };

  const handlePaymentChange = (id, event) => {
  const { name, value } = event.target;

  setPayments((currentPayments) =>
    currentPayments.map((item) =>
      item.id === id
        ? { ...item, [name]: value }
        : item,
    ),
  );

  setSubmitNotice("");
};

const handleAddPayment = () => {
  setPayments((currentPayments) => [
    ...currentPayments,
    {
      id: Math.max(0, ...currentPayments.map((item) => item.id)) + 1,
      metodo_pago: "",
      monto: "",
      referencia: "",
    },
  ]);

  setSubmitNotice("");
};

const handleRemovePayment = (id) => {
  setPayments((currentPayments) =>
    currentPayments.length > 1
      ? currentPayments.filter((item) => item.id !== id)
      : currentPayments
  );

  setSubmitNotice("");
};

  const resetReservationFields = () => {
    const today = toDateInputValue(new Date());
    setCheckIn(today);
    setCheckOut(addDays(today, 1));
    setRooms([createRoomRow(1)]);
    setConMascota(false);
    setGuest({
      nombres: "",
      apellidos: "",
      cedula: "",
      telefono: "",
      nacionalidad: "",
      edad: "",
      estado_civil: "",
      ocupacion: "",
      procedencia: "",
      direccion: "",
      vehiculo_numero: "",
    });
    setClientLookupCedula("");
setPayments([
  {
    id: 1,
    metodo_pago: "",
    monto: "",
    referencia: "",
  },
]);  setRegisterPayment(false);
  };

  const clearReservationSelection = () => {
    setExchangeRateState(null);
    setReservationSearchTerm("");
    setReservationId("");
    setReservationLookupId("");
    resetReservationFields();
    setStep(1);
    setSubmitNotice("");
  };

  const handleReservationSearchChange = (event) => {
    const value = event.target.value;
    if (reservationId) {
      resetReservationFields();
      setStep(1);
    }
    setExchangeRateState(null);
    setReservationSearchTerm(value);
    setReservationId("");
    setReservationLookupId("");
    setSubmitNotice("");
  };

  const handleSelectReservation = (reservation) => {
    const id = String(reservation.id);
    const clientName = `${reservation.cliente?.nombres || ""} ${reservation.cliente?.apellidos || ""}`.trim();
    if (id !== reservationId) setExchangeRateState(null);
    setReservationSearchTerm(`Reserva #${id}${clientName ? ` · ${clientName}` : ""}`);
    setReservationId(id);
    if (id === reservationLookupId) {
      refetchReservation();
    } else {
      setReservationLookupId(id);
    }
    setSubmitNotice("");
  };

  const handleNext = () => {
    if (step === 1 && !canEditGuestDetails) {
      setSubmitNotice("Busca la cédula del huésped antes de continuar.");
      return;
    }
    if (step === 3 && reservationSearchTerm.trim() && !reservationId) {
      setSubmitNotice("Selecciona una reserva de la lista o limpia la búsqueda para continuar sin reserva.");
      return;
    }
    if (step === 3 && reservationId && !reservationData) {
      setSubmitNotice("Espera a que se carguen los datos de la reserva o quita la selección.");
      return;
    }
    const invalidField = stepContentRef.current?.querySelector(":invalid");
    if (invalidField) {
      invalidField.reportValidity();
      return;
    }

    setSubmitNotice("");
    setStep((currentStep) => Math.min(currentStep + 1, 4));
  };

  const handleSubmit = async (event) => {
  event.preventDefault();

  if (step < 4) {
    handleNext();
    return;
  }

  if (reservationId && !reservationData) {
    setSubmitNotice(
      "Consulta la reserva antes de registrar el check-in.",
    );
    return;
  }

  if (reservationData?.alquiler_existente) {
    setSubmitNotice(
      "Esta reserva ya tiene un alquiler registrado.",
    );
    return;
  }

  if (
    registerPayment &&
    !exchangeRate
  ) {
    setSubmitNotice(
      exchangeRateError ||
      "Espera a que se cargue la tasa oficial del euro.",
    );
    return;
  }

  if (
    registerPayment &&
    reservationData &&
    confirmedPaymentsHaveUnsupportedCurrency
  ) {
    setSubmitNotice(
      "No se puede calcular el saldo porque hay un pago confirmado sin tasa de cambio válida.",
    );
    return;
  }

  // Validar los pagos antes de enviarlos.
  if (registerPayment) {
    if (!payments.length) {
      setSubmitNotice(
        "Debes agregar al menos un pago.",
      );
      return;
    }

    for (let index = 0; index < payments.length; index++) {
      const item = payments[index];
      const amount = Number(item.monto);

      if (!item.metodo_pago) {
        setSubmitNotice(
          `Selecciona el método de pago del pago ${index + 1}.`,
        );
        return;
      }

      if (
        !Number.isFinite(amount) ||
        amount <= 0
      ) {
        setSubmitNotice(
          `Introduce un monto válido para el pago ${index + 1}.`,
        );
        return;
      }

      if (
        ["transferencia", "pago_movil"].includes(item.metodo_pago) &&
        !item.referencia.trim()
      ) {
        setSubmitNotice(
          `Introduce la referencia del pago ${index + 1}.`,
        );
        return;
      }
    }

    const totalPagadoEnCentimos = payments.reduce(
      (sum, item) =>
        sum + Math.round(Number(item.monto) * 100),
      0,
    );

    const saldoEnCentimos = Math.round(
      balanceBeforeCurrentPayment * 100,
    );

    if (totalPagadoEnCentimos > saldoEnCentimos) {
      setSubmitNotice(
        "La suma de los pagos supera el saldo pendiente del alquiler.",
      );
      return;
    }
  }

  const payload = {
    cliente: {
      nombres: guestData.nombres,
      apellidos: guestData.apellidos,
      cedula: guestData.cedula,
      telefono: guestData.telefono,
    },

    fecha_entrada: stayCheckIn,
    fecha_salida: stayCheckOut,

    habitaciones: rentalRooms.map((room) => ({
      habitacion_id: Number(room.habitacion_id),
      cantidad_personas: Number(room.cantidad_personas),
      precio_por_persona: Number(room.precio_por_persona),
    })),

    nacionalidad: guestData.nacionalidad,
    edad:
      guestData.edad === ""
        ? undefined
        : Number(guestData.edad),

    estado_civil: guestData.estado_civil,
    ocupacion: guestData.ocupacion,
    procedencia: guestData.procedencia,
    direccion: guestData.direccion,
    vehiculo_numero: guestData.vehiculo_numero,
    con_mascota: hasPet,
  };

  // Enviar todos los pagos en un arreglo.
  if (registerPayment) {
    payload.pagos = payments.map(
      ({ metodo_pago, monto, referencia }) => ({
        metodo_pago,
        monto: Number(monto),
        referencia: referencia.trim(),
        moneda: "EUR",
      }),
    );
  }

  if (reservationData) {
    payload.reserva_id = Number(reservationId);
  }

  try {
    await postRental(payload);
    await onSaved?.();
    onClose();
  } catch (error) {
    setSubmitNotice(getErrorMessage(error));
  }
};
  return (
    <div
      className="modal fade show d-block rental-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rental-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl">
        <div className="modal-content">
          <form onSubmit={handleSubmit}>
            <div className="modal-header">
              <div>
                <span className="rental-modal-eyebrow">Hotel La Paragua</span>
                <h2 className="modal-title fs-5" id="rental-modal-title">
                  Registrar alquiler · Check-in
                </h2>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white"
                aria-label="Cerrar"
                onClick={onClose}
                disabled={submitting}
              />
            </div>

            <div className="modal-body">

              <ol className="rental-stepper" aria-label="Pasos del registro de alquiler">
                {["Datos del huésped", "Información adicional", "Habitación a alquilar", "Forma de pago"].map(
                  (label, index) => {
                    const stepNumber = index + 1;
                    const stepClass =
                      stepNumber === step
                        ? "active"
                        : stepNumber < step
                          ? "complete"
                          : "";

                    return (
                      <li
                        className={stepClass}
                        key={label}
                        aria-current={stepNumber === step ? "step" : undefined}
                      >
                        <span className="rental-step-number">{stepNumber}</span>
                        <span>{label}</span>
                      </li>
                    );
                  },
                )}
              </ol>

              <div ref={stepContentRef}>
              {step === 1 && (
              <section className="rental-form-section" aria-labelledby="guest-section-title">
                <h3 id="guest-section-title">Datos del huésped</h3>
                <div className="rental-guest-block rental-guest-search">
                  <h4>Identificación</h4>
                  <div className="row g-3 align-items-end">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="rental-id">Cédula / documento</label>
                      <input
                        id="rental-id"
                        name="cedula"
                        className="form-control"
                        value={guestData.cedula}
                        onChange={handleGuestChange}
                        maxLength={30}
                        readOnly={Boolean(reservationData)}
                        required
                      />
                    </div>
                    <div className="col-md-4 col-lg-3">
                      <button
                        type="button"
                        className="btn btn-outline-primary w-100"
                        onClick={handleLookupClient}
                        disabled={clientLoading || Boolean(reservationData)}
                      >
                        {clientLoading ? "Buscando..." : "Buscar cliente"}
                      </button>
                    </div>
                    {existingClient && (
                      <div className="col-12">
                        <p className="alert alert-success mb-0" role="status">
                          Cliente encontrado. Sus datos se cargaron automáticamente.
                        </p>
                      </div>
                    )}
                    {clientNotFound && (
                      <div className="col-12">
                        <p className="alert alert-info mb-0" role="status">
                          No hay un cliente registrado con esa cédula. Completa sus datos.
                        </p>
                      </div>
                    )}
                    {clientError && !clientNotFound && searchedCedula && (
                      <div className="col-12">
                        <p className="alert alert-danger mb-0" role="alert">
                          {getErrorMessage(clientError)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {canEditGuestDetails ? (
                  <div className="rental-guest-block">
                    <h4>Datos personales y contacto</h4>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="rental-names">Nombres</label>
                        <input
                          id="rental-names"
                          name="nombres"
                          className="form-control"
                          value={guestData.nombres}
                          onChange={handleGuestChange}
                          maxLength={100}
                          readOnly={Boolean(clientData)}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="rental-surnames">Apellidos</label>
                        <input
                          id="rental-surnames"
                          name="apellidos"
                          className="form-control"
                          value={guestData.apellidos}
                          onChange={handleGuestChange}
                          maxLength={100}
                          readOnly={Boolean(clientData)}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="rental-phone">Teléfono</label>
                        <input
                          id="rental-phone"
                          name="telefono"
                          type="tel"
                          className="form-control"
                          value={guestData.telefono}
                          onChange={handleGuestChange}
                          maxLength={30}
                          readOnly={Boolean(clientData)}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="rental-nationality">Nacionalidad</label>
                        <input
                          id="rental-nationality"
                          name="nacionalidad"
                          className="form-control"
                          value={guest.nacionalidad}
                          onChange={handleGuestChange}
                          maxLength={80}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="rental-age">Edad</label>
                        <input
                          id="rental-age"
                          name="edad"
                          type="number"
                          min="0"
                          max="120"
                          className="form-control"
                          value={guest.edad}
                          onChange={handleGuestChange}
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label" htmlFor="rental-civil-status">Estado civil</label>
                        <select
                          id="rental-civil-status"
                          name="estado_civil"
                          className="form-select"
                          value={guest.estado_civil}
                          onChange={handleGuestChange}
                        >
                          <option value="">Seleccionar</option>
                          <option value="soltero">Soltero/a</option>
                          <option value="casado">Casado/a</option>
                          <option value="divorciado">Divorciado/a</option>
                          <option value="viudo">Viudo/a</option>
                          <option value="union_libre">Unión libre</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="form-text mb-0">
                    Busca la cédula para cargar los datos del huésped.
                  </p>
                )}
              </section>
              )}

              {step === 2 && (
              <section className="rental-form-section" aria-labelledby="extra-section-title">
                <h3 id="extra-section-title">Información adicional</h3>
                <div className="rental-guest-block">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="rental-occupation">Ocupación</label>
                      <input
                        id="rental-occupation"
                        name="ocupacion"
                        className="form-control"
                        value={guest.ocupacion}
                        onChange={handleGuestChange}
                        maxLength={100}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="rental-origin">Procedencia</label>
                      <input
                        id="rental-origin"
                        name="procedencia"
                        className="form-control"
                        value={guest.procedencia}
                        onChange={handleGuestChange}
                        maxLength={150}
                      />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label" htmlFor="rental-address">Dirección</label>
                      <input
                        id="rental-address"
                        name="direccion"
                        className="form-control"
                        value={guest.direccion}
                        onChange={handleGuestChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label" htmlFor="rental-vehicle">Vehículo N.º</label>
                      <input
                        id="rental-vehicle"
                        name="vehiculo_numero"
                        className="form-control"
                        value={guest.vehiculo_numero}
                        onChange={handleGuestChange}
                        maxLength={50}
                      />
                    </div>
                    <div className="col-12">
                      <div className="form-check">
                        <input
                          id="rental-pet"
                          type="checkbox"
                          className="form-check-input"
                          checked={hasPet}
                          disabled={Boolean(reservationData)}
                          onChange={(event) => {
                            setConMascota(event.target.checked);
                            setSubmitNotice("");
                          }}
                        />
                        <label className="form-check-label" htmlFor="rental-pet">
                          El huésped viaja con mascota
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
              )}

              {step === 3 && (
              <section className="rental-form-section" aria-labelledby="stay-section-title">
                <h3 id="stay-section-title">Habitación a alquilar</h3>
                <div className="row g-3 mb-3">
                  <div className="col-12">
                    <label className="form-label" htmlFor="rental-reservation">
                      Reserva asociada (opcional)
                    </label>
                    <div className="input-group">
                      <input
                        id="rental-reservation"
                        type="search"
                        className="form-control"
                        placeholder="Buscar por número, cédula o nombre del cliente"
                        value={reservationSearchTerm}
                        onChange={handleReservationSearchChange}
                        autoComplete="off"
                      />
                      {reservationId && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={submitting}
                          onClick={clearReservationSelection}
                        >
                          Quitar reserva
                        </button>
                      )}
                    </div>
                    <div className="form-text">
                      Selecciona una reserva elegible o deja la búsqueda vacía para un check-in sin reserva.
                    </div>
                  </div>
                  {normalizedReservationSearch && !reservationId && (
                    <div className="col-12">
                      {availableReservationsLoading ? (
                        <p className="text-muted mb-0">Buscando reservas...</p>
                      ) : availableReservationsError ? (
                        <p className="alert alert-danger mb-0" role="alert">
                          {getErrorMessage(availableReservationsError)}
                        </p>
                      ) : matchingReservations.length ? (
                        <div className="list-group" role="listbox" aria-label="Reservas disponibles para check-in">
                          {matchingReservations.map((reservation) => {
                            const client = reservation.cliente;
                            const clientName = `${client?.nombres || ""} ${client?.apellidos || ""}`.trim() || "Cliente sin nombre";
                            const room = reservation.habitacion?.numero
                              ? `Habitación ${reservation.habitacion.numero}`
                              : `Habitación #${reservation.habitacion_id}`;
                            return (
                              <button
                                type="button"
                                className="list-group-item list-group-item-action"
                                key={reservation.id}
                                onClick={() => handleSelectReservation(reservation)}
                                role="option"
                                aria-selected="false"
                              >
                                <span className="d-flex justify-content-between gap-2">
                                  <strong>Reserva #{reservation.id} · {clientName}</strong>
                                  <span className={`badge ${reservation.estado === "confirmada" ? "bg-success" : "bg-warning text-dark"}`}>
                                    {reservation.estado === "confirmada" ? "Confirmada" : "Pendiente"}
                                  </span>
                                </span>
                                <small className="d-block text-muted">
                                  Cédula: {client?.cedula || "—"} · {room}
                                </small>
                                <small className="d-block text-muted">
                                  {formatReservationDate(reservation.fecha_entrada)} – {formatReservationDate(reservation.fecha_salida)}
                                </small>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-muted mb-0">
                          No se encontraron reservas elegibles con ese término.
                        </p>
                      )}
                    </div>
                  )}
                  {reservationId && (
                    <div className="col-12">
                      {reservationLoading ? (
                        <p className="text-muted mb-0">Cargando reserva #{reservationId}...</p>
                      ) : reservationError && reservationLookupId === reservationId ? (
                        <div className="alert alert-danger d-flex justify-content-between align-items-center gap-2 mb-0" role="alert">
                          <span>{getErrorMessage(reservationError)}</span>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={refetchReservation}
                          >
                            Reintentar
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )}
                  {reservationData?.alquiler_existente && (
                    <div className="col-12">
                      <p className="alert alert-warning mb-0" role="alert">
                        Esta reserva ya tiene un alquiler registrado.
                      </p>
                    </div>
                  )}
                  {reservationData && !reservationData.alquiler_existente && (
                    <div className="col-12">
                      <p className="alert alert-info mb-0" role="status">
                        Reserva consultada. Se cargaron los datos del huésped y la estadía.
                      </p>
                      <div className="border rounded p-3 mt-2">
                        <strong>Pagos confirmados</strong>
                        {confirmedPayments.length ? (
                          <>
                            <ul className="mb-1 mt-2">
                              {confirmedPayments.map((paymentRecord) => (
                                <li key={paymentRecord.id}>
                                  {formatCurrency(paymentRecord.monto)} {paymentRecord.moneda}
                                  {paymentRecord.referencia
                                    ? ` · Ref. ${paymentRecord.referencia}`
                                    : ""}
                                </li>
                              ))}
                            </ul>
                            <div className="small text-muted">
                              Totales: {Object.entries(confirmedPaymentsByCurrency)
                                .map(([currency, amount]) => `${formatCurrency(amount)} ${currency}`)
                                .join(" · ")}
                            </div>
                          </>
                        ) : (
                          <p className="small text-muted mb-0 mt-1">
                            Esta reserva no tiene pagos confirmados.
                          </p>
                        )}
                        {confirmedPaymentsHaveUnsupportedCurrency ? (
                            <p className="alert alert-warning mt-2 mb-0" role="alert">
                              No se puede calcular el saldo en euros porque hay un pago confirmado sin tasa de cambio válida.
                            </p>
                        ) : (
                            <div className="small mt-2">
                              <div>Total abonado: €{formatCurrency(confirmedPaymentsInEuros)}</div>
                              <div>Saldo de la reserva: €{formatCurrency(balanceBeforeCurrentPayment)}</div>
                            </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="row g-3 mb-4">
                  <div className="col-sm-4">
                    <label className="form-label" htmlFor="rental-check-in">Entrada</label>
                    <input
                      id="rental-check-in"
                      type="date"
                      className="form-control"
                      value={stayCheckIn}
                      onChange={handleCheckInChange}
                      disabled={Boolean(reservationData)}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label" htmlFor="rental-check-out">Salida</label>
                    <input
                      id="rental-check-out"
                      type="date"
                      className="form-control"
                      min={stayCheckIn ? addDays(stayCheckIn, 1) : undefined}
                      value={stayCheckOut}
                      onChange={(event) => {
                        setCheckOut(event.target.value);
                        setSubmitNotice("");
                      }}
                      disabled={Boolean(reservationData)}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label" htmlFor="rental-nights">Noches</label>
                    <input
                      id="rental-nights"
                      className="form-control"
                      value={nights}
                      readOnly
                    />
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <h4 className="h6 mb-0">Habitaciones</h4>
                  {!reservationData && (
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={() => {
                        setRooms((currentRooms) => [
                          ...currentRooms,
                          createRoomRow(
                            Math.max(0, ...currentRooms.map((room) => room.id)) + 1,
                          ),
                        ]);
                        setSubmitNotice("");
                      }}
                    >
                      <FontAwesomeIcon icon={faPlus} className="me-2" />
                      Agregar habitación
                    </button>
                  )}
                </div>

                {availableRoomsError && !reservationData && (
                  <p className="alert alert-danger" role="alert">
                    {getErrorMessage(availableRoomsError)}
                  </p>
                )}
                {!availableRoomsLoading &&
                  !availableRoomsError &&
                  !reservationData &&
                  (availableRooms || []).length === 0 && (
                    <p className="alert alert-info" role="status">
                      No hay habitaciones disponibles para estas fechas.
                    </p>
                  )}

                <div className="d-grid gap-3">
                  {rentalRooms.map((room, index) => {
                    const roomTotal =
                      Number(room.cantidad_personas || 0) *
                      Number(room.precio_por_persona || 0) *
                      nights;

                    return (
                      <div className="rental-room-row" key={room.id}>
                        <div className="row g-3 align-items-end">
                          <div className="col-sm-3">
                            <label className="form-label" htmlFor={`rental-room-number-${room.id}`}>
                              Hab. N.º
                            </label>
                            <select
                              id={`rental-room-number-${room.id}`}
                              name="habitacion_id"
                              className="form-select"
                              value={room.habitacion_id}
                              onChange={(event) => handleRoomChange(room.id, event)}
                              disabled={Boolean(reservationData)}
                              required
                            >
                              {reservationRoom && (
                                <option value={reservationRoom.habitacion_id}>
                                  {reservationRoom.numero}
                                </option>
                              )}
                              <option value="">
                                {availableRoomsLoading
                                  ? "Buscando habitaciones..."
                                  : "Seleccionar habitación"}
                              </option>
                              {(availableRooms || [])
                                .filter((availableRoom) => (
                                  String(availableRoom.id) === room.habitacion_id ||
                                  !rooms.some((otherRoom) => (
                                    otherRoom.id !== room.id &&
                                    otherRoom.habitacion_id === String(availableRoom.id)
                                  ))
                                ))
                                .map((availableRoom) => (
                                  <option key={availableRoom.id} value={availableRoom.id}>
                                    {availableRoom.numero} · capacidad {availableRoom.capacidad}
                                  </option>
                                ))}
                            </select>
                          </div>
                          <div className="col-sm-3">
                            <label className="form-label" htmlFor={`rental-room-guests-${room.id}`}>
                              Personas
                            </label>
                            <input
                              id={`rental-room-guests-${room.id}`}
                              name="cantidad_personas"
                              type="number"
                              className="form-control"
                              min="1"
                              max={room.capacidad || 7}
                              value={room.cantidad_personas}
                              onChange={(event) => handleRoomChange(room.id, event)}
                              disabled={Boolean(reservationData)}
                              required
                            />
                          </div>
                          <div className="col-sm-3">
                            <label className="form-label" htmlFor={`rental-room-price-${room.id}`}>
                              Precio por persona (€)
                            </label>
                            <input
                              id={`rental-room-price-${room.id}`}
                              className="form-control"
                              value={room.precio_por_persona}
                              readOnly
                            />
                          </div>
                          <div className="col-sm-2">
                            <span className="form-label d-block">Total (€)</span>
                            <output className="rental-room-total">
                              {formatCurrency(roomTotal)}
                            </output>
                          </div>
                          <div className="col-sm-1 d-flex justify-content-end">
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              aria-label={`Quitar habitación ${index + 1}`}
                              title="Quitar habitación"
                              disabled={rooms.length === 1 || Boolean(reservationData)}
                              onClick={() => {
                                setRooms((currentRooms) =>
                                  currentRooms.filter((item) => item.id !== room.id),
                                );
                                setSubmitNotice("");
                              }}
                            >
                              <FontAwesomeIcon icon={faTrash} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
              )}

              {step === 3 && (
              <div className="rental-grand-total" aria-live="polite">
                <span>Total del alquiler</span>
                <strong>€ {formatCurrency(total)}</strong>
              </div>
              )}

             
{step === 4 && (
  <section
    className="rental-form-section"
    aria-labelledby="payment-section-title"
  >
    <h3 id="payment-section-title">Forma de pago</h3>

    <div className="rental-payment-summary">
      <span>Total del alquiler</span>
      <strong>€ {formatCurrency(total)}</strong>
    </div>

    {reservationData && (
      <div className="small text-muted mt-2">
        Saldo pendiente de la reserva:
        {" "}
        € {formatCurrency(balanceBeforeCurrentPayment)}
      </div>
    )}

    <div className="form-check mt-3">
      <input
        id="rental-register-payment"
        className="form-check-input"
        type="checkbox"
        checked={registerPayment}
        disabled={Boolean(
          balanceBeforeCurrentPayment <= 0 ||
          (
            reservationData &&
            confirmedPaymentsHaveUnsupportedCurrency
          )
        )}
        onChange={(event) => {
          const checked = event.target.checked;

          setRegisterPayment(checked);

          if (!checked) {
            setPayments([
              {
                id: 1,
                metodo_pago: "",
                monto: "",
                referencia: "",
              },
            ]);
          }

          setSubmitNotice("");
        }}
      />

      <label
        className="form-check-label"
        htmlFor="rental-register-payment"
      >
        Registrar pagos ahora
      </label>
    </div>

    {registerPayment ? (
      <>
        <div className="d-flex justify-content-between align-items-center mt-4 mb-3">
          <h4 className="h6 mb-0">
            Pagos recibidos
          </h4>

          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={handleAddPayment}
          >
            <FontAwesomeIcon
              icon={faPlus}
              className="me-2"
            />
            Agregar pago
          </button>
        </div>

        <div className="d-grid gap-3">
          {payments.map((item, index) => (
            <div
              className="rental-room-row"
              key={item.id}
            >
              <div className="d-flex justify-content-between align-items-center mb-3">
                <strong>
                  Pago {index + 1}
                </strong>

                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  title="Eliminar pago"
                  aria-label={`Eliminar pago ${index + 1}`}
                  disabled={payments.length === 1}
                  onClick={() => handleRemovePayment(item.id)}
                >
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label
                    className="form-label"
                    htmlFor={`rental-payment-method-${item.id}`}
                  >
                    Método de pago
                  </label>

                  <select
                    id={`rental-payment-method-${item.id}`}
                    name="metodo_pago"
                    className="form-select"
                    value={item.metodo_pago}
                    onChange={(event) =>
                      handlePaymentChange(item.id, event)
                    }
                    required
                  >
                    <option value="">
                      Seleccionar método
                    </option>

                    <option value="efectivo">
                      Efectivo
                    </option>

                    <option value="transferencia">
                      Transferencia
                    </option>

                    <option value="pago_movil">
                      Pago Móvil
                    </option>

                    <option value="tarjeta">
                      Tarjeta
                    </option>

                    <option value="otro">
                      Otro
                    </option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label
                    className="form-label"
                    htmlFor={`rental-payment-amount-${item.id}`}
                  >
                    Monto recibido (€)
                  </label>

                  <input
                    id={`rental-payment-amount-${item.id}`}
                    name="monto"
                    type="number"
                    className="form-control"
                    min="0.01"
                    step="0.01"
                    value={item.monto}
                    onChange={(event) =>
                      handlePaymentChange(item.id, event)
                    }
                    required
                  />
                </div>

                {[
                  "transferencia",
                  "pago_movil",
                ].includes(item.metodo_pago) && (
                  <div className="col-12">
                    <label
                      className="form-label"
                      htmlFor={`rental-payment-reference-${item.id}`}
                    >
                      {item.metodo_pago === "pago_movil"
                        ? "Referencia de Pago Móvil"
                        : "Referencia de transferencia"}
                    </label>

                    <input
                      id={`rental-payment-reference-${item.id}`}
                      name="referencia"
                      className="form-control"
                      value={item.referencia}
                      onChange={(event) =>
                        handlePaymentChange(item.id, event)
                      }
                      maxLength={100}
                      required
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="rental-payment-summary mt-4">
          <span>Total recibido</span>

          <strong>
            € {formatCurrency(currentPaymentInEuros)}
          </strong>
        </div>

        <div className="rental-payment-balance mt-3">
          <span>Saldo pendiente</span>

          <strong>
            {reservationData &&
            confirmedPaymentsHaveUnsupportedCurrency
              ? "No disponible"
              : `€ ${formatCurrency(pendingBalance)}`}
          </strong>
        </div>

        <p className="form-text mb-0 mt-2">
          El pago se registra en euros.
          Equivalente a bolívares:
          {" "}
          {paymentAmountInBolivares === null
            ? "calculando..."
            : `Bs. ${formatCurrency(paymentAmountInBolivares)}`}

          {exchangeRateLoading
            ? " Consultando tasa..."
            : exchangeRate
              ? ` Tasa actual: ${formatCurrency(exchangeRate)} Bs./€`
              : ""}

          {exchangeRateError && (
            <>
              {" "}
              {exchangeRateError}
              {" "}

              <button
                type="button"
                className="btn btn-link btn-sm p-0 align-baseline"
                onClick={() => setExchangeRateState(null)}
              >
                Reintentar
              </button>
            </>
          )}
        </p>

        {currentPaymentInEuros > balanceBeforeCurrentPayment && (
          <div
            className="alert alert-danger mt-3 mb-0"
            role="alert"
          >
            La suma de los pagos supera el saldo pendiente.
          </div>
        )}
      </>
    ) : (
      <p className="form-text mb-0 mt-2">
        Puedes continuar sin registrar pagos ahora.
      </p>
    )}
  </section>
              )}
              </div>

              {submitNotice && (
              <p className="alert alert-danger mt-3 mb-0" role="alert">
                  {submitNotice}
                </p>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={submitting}
              >
                Cancelar
              </button>
              <div className="d-flex gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setSubmitNotice("");
                      setStep((currentStep) => Math.max(currentStep - 1, 1));
                    }}
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="me-2" />
                    Anterior
                  </button>
                )}
                {step < 4 ? (
                  <button
                    key="next-step"
                    type="button"
                    className="btn btn-dark"
                    onClick={handleNext}
                  >
                    Siguiente paso
                    <FontAwesomeIcon icon={faArrowRight} className="ms-2" />
                  </button>
                ) : (
                  <button
                    key="submit-rental"
                    type="submit"
                    className="btn btn-dark"
                    disabled={submitting || Boolean(reservationData?.alquiler_existente)}
                  >
                  {submitting ? "Registrando..." : "Registrar alquiler"}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}