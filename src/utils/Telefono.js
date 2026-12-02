export const formatearTelefonoVenezolano = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits.length > 4
    ? `${digits.slice(0, 4)}-${digits.slice(4)}`
    : digits;
};
