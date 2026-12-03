import { useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { absoluteUrl } from '../../lib/router';

/**
 * Share row: copy the canonical URL or open the native share sheet.
 * The status is announced politely and both actions keep a 44 px target.
 */
export default function ShareRow({ path, title }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const url = absoluteUrl(path);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(t('sprintG.share.copyLabel'), url);
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // The visitor dismissed the sheet: nothing to report.
      }
      return;
    }
    copy();
  };

  return (
    <div className="se-share" aria-labelledby="se-share-title">
      <p id="se-share-title" className="se-share__title">{t('sprintG.share.title')}</p>
      <div className="se-share__actions">
        <button type="button" className="se-share__button" onClick={copy}>
          {t('sprintG.share.copy')}
        </button>
        <button type="button" className="se-share__button" onClick={share}>
          {t('sprintG.share.native')}
        </button>
      </div>
      <p className="se-share__status" role="status" aria-live="polite">
        {copied ? t('sprintG.share.copied') : ''}
      </p>
    </div>
  );
}
