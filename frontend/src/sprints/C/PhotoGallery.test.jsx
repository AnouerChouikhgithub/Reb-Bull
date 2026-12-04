// Guards H6 from AUDIT.md: the gallery requested its 1280 px slide and both
// neighbours during the first load, long before the gallery was near the
// viewport. The markup must stay in the prerendered HTML (no JavaScript), but
// the decode and the neighbour warm-up wait until the section approaches.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import PhotoGallery from './PhotoGallery';
import { I18nProvider } from '../../i18n/I18nProvider';

let observers = [];
let imageSpy;

class FakeIntersectionObserver {
  constructor(callback) {
    this.callback = callback;
    this.targets = [];
    observers.push(this);
  }

  observe(target) {
    this.targets.push(target);
  }

  disconnect() {
    this.targets = [];
  }

  trigger(isIntersecting) {
    this.callback([{ isIntersecting, target: this.targets[0] }], this);
  }
}

function renderGallery() {
  return render(
    <I18nProvider initialLanguage="en">
      <PhotoGallery />
    </I18nProvider>,
  );
}

beforeEach(() => {
  observers = [];
  imageSpy = vi.fn(function MockImage() {
    this.decoding = '';
    this.src = '';
  });
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  vi.stubGlobal('Image', imageSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('gallery image loading', () => {
  it('keeps a real photo in the markup but none of the 1280 px files', () => {
    const view = renderGallery();
    const slide = view.container.querySelector('.gallery__image');

    expect(slide).toBeTruthy();
    expect(slide.getAttribute('src')).toContain('320');
    expect(slide.getAttribute('src')).not.toContain('1280');
    expect(slide.getAttribute('width')).toBe('1280');
    expect(slide.getAttribute('height')).toBe('691');
    expect(slide.getAttribute('loading')).toBe('lazy');
  });

  it('does not warm the neighbours until the gallery is near the viewport', () => {
    renderGallery();

    expect(observers).toHaveLength(1);
    expect(imageSpy).not.toHaveBeenCalled();

    act(() => {
      observers[0].trigger(true);
    });

    expect(imageSpy).toHaveBeenCalledTimes(2);
    const sources = imageSpy.mock.instances.map((image) => image.src).join(' ');
    expect(sources).toContain('delta-1280');
    expect(sources).toContain('cliffs-1280');

    const slide = document.querySelector('.gallery__image');
    expect(slide.getAttribute('src')).toContain('thermals-1280');
  });
});
