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
