/**
 * Contact-form validation rules shared by the browser and the contact
 * function. The server always re-validates; these limits are not a security
 * boundary on their own.
 */

/** Four original topics used by the category chooser, FAQ and form. */
export const CONTACT_CATEGORY_IDS = Object.freeze([
  'field-notes',
  'flights',
  'events',
  'project',
])

export const VALIDATION = Object.freeze({
  /** Letters (any script), combining marks, spaces, apostrophes, hyphens, periods. */
  namePattern: /^[\p{L}\p{M}\s'’.-]+$/u,
  /** Pragmatic email shape check; length is capped separately. */
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  maxNameLength: 200,
  maxEmailLength: 254,
  /** Subject is a short summary, not a second message body. */
  minSubjectLength: 3,
  maxSubjectLength: 120,
  /** Server hard limit, mirrored by the textarea. */
  maxMessageLength: 5000,
  /** Request body ceiling for /api/contact (UTF-8 bytes). */
  maxRequestBodyBytes: 16 * 1024,
})

/** True when `value` is one of the four published contact topics. */
export function isContactCategory(value) {
  return CONTACT_CATEGORY_IDS.includes(value)
}
