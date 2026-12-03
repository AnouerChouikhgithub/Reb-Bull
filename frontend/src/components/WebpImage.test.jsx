import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import WebpImage from './WebpImage';

describe('WebpImage', () => {
  it('prefers the requested generated variant', () => {
    render(<WebpImage src="/Events/ROBOKIDS2026/a.jfif" size="main" alt="Workshop" />);
    const source = document.querySelector('picture source');
    expect(source).toHaveAttribute('srcset', '/Events/ROBOKIDS2026/a-main.webp');
    expect(screen.getByAltText('Workshop')).toHaveAttribute('src', '/Events/ROBOKIDS2026/a.jfif');
  });

  it('removes a failed source, tries the single WebP, then the original', () => {
    render(<WebpImage src="/Events/ROBOKIDS2026/a.jfif" size="thumb" alt="Workshop" />);
    const image = screen.getByAltText('Workshop');

    fireEvent.error(image);
    expect(document.querySelector('picture source')).toBeNull();
    expect(image.getAttribute('src')).toBe('/Events/ROBOKIDS2026/a.webp');
    expect(image.dataset.webpFallback).toBe('legacy');

    fireEvent.error(image);
    expect(image.getAttribute('src')).toBe('/Events/ROBOKIDS2026/a.jfif');
    expect(image.dataset.webpFallback).toBe('original');
  });

  it('calls the consumer error handler only after the original fails', () => {
    const onError = vi.fn();
    render(<WebpImage src="/me.jpg" size="main" alt="Portrait" onError={onError} />);
    const image = screen.getByAltText('Portrait');

    fireEvent.error(image);
    expect(onError).not.toHaveBeenCalled();
    fireEvent.error(image);
    expect(onError).not.toHaveBeenCalled();
    fireEvent.error(image);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('renders a plain image when no convertible variant exists', () => {
    render(<WebpImage src="/Projects/logos/Carthago.svg" alt="Carthago" />);
    expect(document.querySelector('picture')).toBeNull();
    expect(screen.getByAltText('Carthago')).toHaveAttribute('src', '/Projects/logos/Carthago.svg');
  });
});
