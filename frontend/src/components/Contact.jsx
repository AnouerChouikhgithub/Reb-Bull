import { useEffect, useRef, useState } from 'react';
import { sendContact, ContactError } from '../lib/sendContact';
import { useI18n } from '../i18n/I18nProvider';
import { useFormValidation } from '../hooks/useFormValidation';
import { VALIDATION } from '../constants/formValidation';
import { CONTACT_CATEGORIES } from '../sprints/F/contactContent';

/** Tab order of the validated fields, used to focus the first invalid one. */
const FIELD_ORDER = ['name', 'email', 'category', 'subject', 'message'];

const EMPTY_VALUES = {
  name: '',
  email: '',
  category: '',
  subject: '',
  message: '',
};

const ERROR_KEY_BY_CODE = {
  offline: 'contact.offline',
  'rate-limited': 'contact.rateLimited',
};

/**
 * Contact form shared by the #/contact page. The category can be controlled
 * by the page so the FAQ filter and the select stay in sync; without props it
 * manages its own category for standalone use.
 */
export default function Contact({ category, onCategoryChange }) {
  const { t } = useI18n();
  const { errors, validate, validateField, clearErrors } = useFormValidation();
  const [values, setValues] = useState(EMPTY_VALUES);
  const [status, setStatus] = useState(null); // { kind: 'ok' | 'error', text }
  const [isSending, setIsSending] = useState(false);
  const [isSubmitAttempted, setIsSubmitAttempted] = useState(false);
  const statusRef = useRef(null);
  const websiteRef = useRef(null);
  const fieldRefs = useRef({});

  const selectedCategory = category ?? values.category;
  const current = { ...values, category: selectedCategory };

  // Failed validation: move focus to the first invalid field so keyboard and
  // screen-reader users land on the problem instead of the end of the form.
  useEffect(() => {
    if (!isSubmitAttempted) return;
    setIsSubmitAttempted(false);

    const firstInvalid = FIELD_ORDER.find((field) => errors[field]);
    if (firstInvalid) fieldRefs.current[firstInvalid]?.focus();
  }, [errors, isSubmitAttempted]);

  // Announcing a result is not enough: put focus on it so the outcome is not
  // missed after the submit button keeps its focus.
  useEffect(() => {
    if (status) statusRef.current?.focus();
  }, [status]);

  const update = (field, value) => {
    const next = { ...current, [field]: value };
    setValues((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) validateField(field, next);
  };

  const updateCategory = (value) => {
    const next = { ...current, category: value };
    if (onCategoryChange) onCategoryChange(value);
    else setValues((previous) => ({ ...previous, category: value }));
    if (errors.category) validateField('category', next);
  };

  const validateOnBlur = (field) => () => validateField(field, current);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSending) return;

    const cleaned = {
      name: current.name.trim(),
      email: current.email.trim(),
      category: current.category,
      subject: current.subject.trim(),
      message: current.message.trim(),
    };

    clearErrors();
    setStatus(null);

    if (!validate(cleaned)) {
      setIsSubmitAttempted(true);
      return;
    }

    setIsSending(true);

    try {
      await sendContact({
        from_name: cleaned.name,
        from_email: cleaned.email,
        category: cleaned.category,
        subject: cleaned.subject,
        message: cleaned.message,
        website: websiteRef.current?.value ?? '',
      });
      setStatus({ kind: 'ok', text: t('contact.sent') });
      setValues(EMPTY_VALUES);
      if (onCategoryChange) onCategoryChange('');
      if (websiteRef.current) websiteRef.current.value = '';
    } catch (err) {
      const text = t(
        err instanceof ContactError
          ? ERROR_KEY_BY_CODE[err.code] ?? 'contact.failed'
          : 'contact.failed',
      );
      setStatus({ kind: 'error', text });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="se-form-section" aria-labelledby="se-contact-form-title">
      <h2 id="se-contact-form-title" className="se-form__title">
        {t('sprintF.contact.formTitle')}
      </h2>

      <form className="se-form" noValidate onSubmit={handleSubmit}>
        <input
          ref={websiteRef}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="se-form__honeypot"
        />

        <div className="se-form__row">
          <label className="se-form__field">
            <span className="se-form__label">
              {t('contact.nameLabel')} <sup aria-hidden="true">*</sup>
            </span>
            <input
              ref={(element) => {
                fieldRefs.current.name = element;
              }}
              type="text"
              name="from_name"
              placeholder={t('contact.name')}
              value={current.name}
              onChange={(event) => update('name', event.target.value)}
              onBlur={validateOnBlur('name')}
              required
              autoComplete="name"
              maxLength={VALIDATION.maxNameLength}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
            />
            {errors.name && (
              <span id="contact-name-error" className="se-form__error" role="alert">
                {t(errors.name)}
              </span>
            )}
          </label>

          <label className="se-form__field">
            <span className="se-form__label">
              {t('contact.emailLabel')} <sup aria-hidden="true">*</sup>
            </span>
            <input
              ref={(element) => {
                fieldRefs.current.email = element;
              }}
              type="email"
              name="from_email"
              placeholder={t('contact.email')}
              value={current.email}
              onChange={(event) => update('email', event.target.value)}
              onBlur={validateOnBlur('email')}
              required
              autoComplete="email"
              inputMode="email"
              maxLength={VALIDATION.maxEmailLength}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
            />
            {errors.email && (
              <span id="contact-email-error" className="se-form__error" role="alert">
                {t(errors.email)}
              </span>
            )}
          </label>
        </div>

        <div className="se-form__row">
          <label className="se-form__field">
            <span className="se-form__label">
              {t('contact.categoryLabel')} <sup aria-hidden="true">*</sup>
            </span>
            <select
              ref={(element) => {
                fieldRefs.current.category = element;
              }}
              name="category"
              value={current.category}
              onChange={(event) => updateCategory(event.target.value)}
              onBlur={validateOnBlur('category')}
              required
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'contact-category-error' : undefined}
            >
              <option value="">{t('contact.categoryPlaceholder')}</option>
              {CONTACT_CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {t(`sprintF.contact.categories.${item.id}.label`)}
                </option>
              ))}
            </select>
            {errors.category && (
              <span id="contact-category-error" className="se-form__error" role="alert">
                {t(errors.category)}
              </span>
            )}
          </label>

          <label className="se-form__field">
            <span className="se-form__label">
              {t('contact.subjectLabel')} <sup aria-hidden="true">*</sup>
            </span>
            <input
              ref={(element) => {
                fieldRefs.current.subject = element;
              }}
              type="text"
              name="subject"
              placeholder={t('contact.subject')}
              value={current.subject}
              onChange={(event) => update('subject', event.target.value)}
              onBlur={validateOnBlur('subject')}
              required
              maxLength={VALIDATION.maxSubjectLength}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
            />
            {errors.subject && (
              <span id="contact-subject-error" className="se-form__error" role="alert">
                {t(errors.subject)}
              </span>
            )}
          </label>
        </div>

        <label className="se-form__field">
          <span className="se-form__label">
            {t('contact.messageLabel')} <sup aria-hidden="true">*</sup>
          </span>
          <textarea
            ref={(element) => {
              fieldRefs.current.message = element;
            }}
            name="message"
            rows="7"
            placeholder={t('contact.message')}
            value={current.message}
            onChange={(event) => update('message', event.target.value)}
            onBlur={validateOnBlur('message')}
            required
            maxLength={VALIDATION.maxMessageLength}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
          />
          {errors.message && (
            <span id="contact-message-error" className="se-form__error" role="alert">
              {t(errors.message)}
            </span>
          )}
        </label>

        <div className="se-form__actions">
          <button
            type="submit"
            className="sa-button se-form__submit"
            aria-disabled={isSending}
            aria-busy={isSending}
          >
            {isSending ? t('contact.sending') : t('contact.send')}
          </button>
          <p className="se-form__note">{t('sprintF.contact.unofficialLabel')}</p>
        </div>

        {status && (
          <p
            ref={statusRef}
            tabIndex={-1}
            className={`se-form__status${status.kind === 'error' ? ' se-form__status--error' : ''}`}
            role={status.kind === 'error' ? 'alert' : 'status'}
            aria-atomic="true"
          >
            {status.text}
          </p>
        )}
      </form>
    </section>
  );
}
