import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import Dialog from './Dialog';
import captions from './media/dawn-line.en.vtt?url';

/**
 * The <video> element exists only while this dialog is mounted: it is created
 * on click and removed on close. No autoplay attribute — the visitor presses
 * play, and metadata alone is fetched until then.
 */
export default function VideoModal({ video, onClose }) {
  const { t } = useI18n();
  const base = `home.videos.${video.id}`;
  const playerRef = useRef(null);
  const trackRef = useRef(null);

  // Blink keeps a text track's owner alive through its track registry, so a
  // closed dialog would otherwise retain the video element and the whole
  // modal subtree (AUDIT.md, investigation 6). The track is detached in the
  // cleanup and put back if the effect runs a second time, so captions survive
  // Strict Mode's mount → cleanup → mount and stay attached while it is open.
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return undefined;
    const track = player.querySelector('track') ?? trackRef.current;
    if (track && !track.isConnected) player.appendChild(track);
    return () => {
      if (!track) return;
      trackRef.current = track;
      track.remove();
    };
  }, []);

  return (
    <Dialog
      labelledBy="video-modal-title"
      onClose={onClose}
      closeLabel={t('dialog.close')}
      className="video-modal"
    >
      <p className="video-modal__eyebrow">
        {t(`${base}.category`)}
        <span aria-hidden="true"> · </span>
        {t(`${base}.duration`)}
      </p>
      <h2 id="video-modal-title" className="video-modal__title">
        {t(`${base}.title`)}
      </h2>
      <video
        ref={playerRef}
        className="video-modal__player"
        controls
        playsInline
        preload="metadata"
        poster={video.poster.src}
        width="640"
        height="360"
        aria-label={t('video.label')}
      >
        <source src={video.src} type="video/webm" />
        <track kind="captions" src={captions} srcLang="en" label="English" default />
        {t('video.unsupported')}
      </video>
      <p className="video-modal__note">{t('video.note')}</p>
    </Dialog>
  );
}
