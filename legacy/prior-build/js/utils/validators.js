/** Validate a standard Indian mobile number written as ten digits. */
export function isIndianMobile(value) {
  return /^[6-9]\d{9}$/.test(String(value).replace(/\s+/g, ''));
}

/** Validate an Indian six-digit postal PIN code. */
export function isIndianPin(value) {
  return /^[1-9]\d{5}$/.test(String(value).trim());
}

/** Validate a basic email address for client-side form feedback. */
export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}
