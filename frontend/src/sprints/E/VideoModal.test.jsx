// Investigation 6 in AUDIT.md: each open/close of the video dialog left the
// whole dialog subtree in memory. The retainer chain was the captions track:
// Blink's text-track registry keeps the video element, and with it the dialog,
// alive after React removed the portal. Detaching the track before unmount
// releases the subtree. This test pins that cleanup.
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import VideoModal from './VideoModal';
import { I18nProvider } from '../../i18n/I18nProvider';

const video = {
  id: 'dawn-line',
  src: '/media/dawn-line.webm',
  poster: { src: '/media/dawn-line.webp' },
};

describe('video dialog cleanup', () => {
  it('keeps the captions track while open', () => {
    render(
      <I18nProvider initialLanguage="en">
        <VideoModal video={video} onClose={() => {}} />
      </I18nProvider>,
    );

    const player = document.querySelector('video');
    expect(player).toBeTruthy();
    expect(player.querySelectorAll('track')).toHaveLength(1);
  });

  it('keeps the captions after Strict Mode re-runs the effects', () => {
    render(
      <StrictMode>
        <I18nProvider initialLanguage="en">
          <VideoModal video={video} onClose={() => {}} />
        </I18nProvider>
      </StrictMode>,
    );

    const player = document.querySelector('video');
    expect(player).toBeTruthy();
    expect(player.querySelectorAll('track')).toHaveLength(1);
  });

  it('detaches the captions track before the dialog is unmounted', () => {
    const view = render(
      <I18nProvider initialLanguage="en">
        <VideoModal video={video} onClose={() => {}} />
      </I18nProvider>,
    );
    const player = document.querySelector('video');

    view.unmount();

    expect(player.querySelectorAll('track')).toHaveLength(0);
  });
});
