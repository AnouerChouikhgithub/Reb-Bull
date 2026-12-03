import { useState } from 'react'
import { VALIDATION, isContactCategory } from '../constants/formValidation'

/**
 * Contact-form validation hook — mirrors the server-side rules in
 * netlify/functions/contact.mjs (keep both in sync via VALIDATION constants).
 *
 * validate(values) → boolean, with errors stored as i18n keys.
 * validateField(field, values) → validates one field for inline feedback.
 */
function getErrors({ name = '', email = '', category = '', subject = '', message = '' } = {}) {
  const nextErrors = {}

  if (!name) {
    nextErrors.name = 'contact.nameRequired'
  } else if (name.length > VALIDATION.maxNameLength) {
    nextErrors.name = 'contact.nameTooLong'
  } else if (!VALIDATION.namePattern.test(name)) {
    nextErrors.name = 'contact.nameLetters'
  }

  if (!email) {
    nextErrors.email = 'contact.emailRequired'
  } else if (email.length > VALIDATION.maxEmailLength) {
    nextErrors.email = 'contact.emailTooLong'
  } else if (!VALIDATION.emailPattern.test(email)) {
    nextErrors.email = 'contact.emailValid'
  }

  if (!category) {
    nextErrors.category = 'contact.categoryRequired'
  } else if (!isContactCategory(category)) {
    nextErrors.category = 'contact.categoryValid'
  }

  if (!subject) {
    nextErrors.subject = 'contact.subjectRequired'
  } else if (subject.length < VALIDATION.minSubjectLength) {
    nextErrors.subject = 'contact.subjectTooShort'
  } else if (subject.length > VALIDATION.maxSubjectLength) {
    nextErrors.subject = 'contact.subjectTooLong'
  }

  if (!message) {
    nextErrors.message = 'contact.messageRequired'
  } else if (message.length > VALIDATION.maxMessageLength) {
    nextErrors.message = 'contact.messageTooLong'
  }

  return nextErrors
}

export function useFormValidation() {
  const [errors, setErrors] = useState({})

  const validate = (values) => {
    const nextErrors = getErrors(values)
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const validateField = (field, values) => {
    const nextErrors = getErrors(values)
    setErrors((previous) => {
      const next = { ...previous }
      if (nextErrors[field]) next[field] = nextErrors[field]
      else delete next[field]
      return next
    })
    return !nextErrors[field]
  }

  const clearErrors = () => setErrors({})

  return { errors, validate, validateField, clearErrors }
}

export default useFormValidation
