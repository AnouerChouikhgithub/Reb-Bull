/**
 * Contact-form validation rules shared by the browser and the Netlify
 * Function. The server always re-validates; these limits are not a security
 * boundary on their own.
 */
export const VALIDATION = Object.freeze({
  /** Letters (any script), combining marks, spaces, apostrophes, hyphens, periods. */
  namePattern: /^[\p{L}\p{M}\s'’.-]+$/u,
  /** Pragmatic email shape check; length is capped separately. */
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  maxNameLength: 200,
  maxEmailLength: 254,
  maxPhoneLength: 32,
  minPhoneDigits: 7,
  maxPhoneDigits: 15,
  /** Server hard limit, mirrored by the textarea. */
  maxMessageLength: 5000,
  /** Request body ceiling for /api/contact (UTF-8 bytes). */
  maxRequestBodyBytes: 16 * 1024,
})

/** Trim a phone value without changing the formatting the visitor typed. */
export function normalizePhoneNumber(value) {
  return String(value ?? '').trim()
}

/**
 * Accepts common international formats: an optional leading `+`, digits, and
 * spaces, dots, hyphens or one pair of parentheses. Rejects letters, malformed
 * separators and implausible digit counts (7–15 digits).
 */
export function isValidPhoneNumber(value) {
  const phone = normalizePhoneNumber(value)
  if (!phone || phone.length > VALIDATION.maxPhoneLength) return false
  if (!/^\+?[\d(]/.test(phone) || !/\d$/.test(phone)) return false
  if (!/^\+?[\d\s().-]+$/.test(phone)) return false
  if (/[\s().-]{3,}/.test(phone)) return false

  const openingParens = (phone.match(/\(/g) ?? []).length
  const closingParens = (phone.match(/\)/g) ?? []).length
  if (openingParens !== closingParens || openingParens > 1) return false

  const digits = phone.replace(/\D/g, '')
  return digits.length >= VALIDATION.minPhoneDigits
    && digits.length <= VALIDATION.maxPhoneDigits
}
