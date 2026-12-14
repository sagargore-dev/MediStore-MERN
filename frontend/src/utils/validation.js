export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Check whether an email string matches standard email format.
 */
export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || "").trim());
}

/**
 * Return an inline validation message when an email field has been touched and is invalid.
 */
export function getEmailHelperText(email, touched) {
  if (!touched) return "";
  const trimmed = String(email || "").trim();
  if (!trimmed) return "Email is required.";
  if (!isValidEmail(trimmed)) return "Please enter a valid email address.";
  return "";
}

/**
 * Check whether a phone string contains 10 to 15 digits.
 */
export function isValidPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Check whether a postal / PIN code contains 6 digits (or 5-10 digits).
 */
export function isValidPincode(pincode) {
  const digits = String(pincode || "").replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 10;
}
