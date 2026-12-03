import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n/I18nProvider';

/**
 * Modal used by the disciplines and events sections. The caller passes text
 * that is already translated, so the dialog itself only owns its chrome.
 */
export default function DetailView({ item, kind, onClose }) {
  const { t } = useI18n();
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = dialog.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [onClose]);

  if (!item) return null;

  const title = item.name || item.title;

  return createPortal(
    <div
      className="detail-view__backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--overlay)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem',
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-view-title"
        className="detail-view__dialog"
        style={{
          background: 'var(--surface)',
          color: 'var(--text)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.5rem',
          maxWidth: '32rem',
          width: '100%',
          maxHeight: '80vh',
          overflow: 'auto',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'start' }}>
          <h2 id="detail-view-title" style={{ margin: 0 }}>{title}</h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="detail-view__close"
            onClick={onClose}
            aria-label={t('detail.close')}
            style={{ minWidth: '2.5rem', minHeight: '2.5rem' }}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {kind === 'discipline' && (
          <>
            <p style={{ marginTop: '0.75rem' }}>
              <strong>{t('detail.level')}:</strong> {item.level}
            </p>
            <p>{item.description}</p>
            <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>{t('detail.tags')}: {item.tags.join(', ')}</p>
          </>
        )}

        {kind === 'event' && (
          <>
            <p style={{ marginTop: '0.75rem' }}>
              <strong>{t('detail.date')}:</strong> {item.date}
            </p>
            <p>
              <strong>{t('detail.location')}:</strong> {item.location}
            </p>
            <p>
              <strong>{t('detail.discipline')}:</strong> {item.discipline}
            </p>
            <p>
              <strong>{t('detail.status')}:</strong> {item.status}
            </p>
            <p>{item.description}</p>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
