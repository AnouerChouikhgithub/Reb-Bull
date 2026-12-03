import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { useModalAccessibility } from './useModalAccessibility';

function Dialog({ onClose, triggerRef }) {
  const panelRef = useRef(null);
  useModalAccessibility({ panelRef, onClose, triggerRef });

  return (
    <div ref={panelRef} role="dialog" aria-label="Test dialog">
      <button type="button">First</button>
      <button type="button">Last</button>
    </div>
  );
}

describe('useModalAccessibility', () => {
  it('focuses the panel, wraps Tab, closes on Escape and restores the trigger', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Open';
    document.body.appendChild(trigger);
    trigger.focus();

    const onClose = vi.fn();
    const triggerRef = { current: trigger };
    const { unmount } = render(<Dialog onClose={onClose} triggerRef={triggerRef} />);

    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });
    expect(first).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');

    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();

    first.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();

    unmount();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });
});
