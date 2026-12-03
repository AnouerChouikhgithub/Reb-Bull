import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Contact from './Contact';
import { ContactError, sendContact } from '../lib/sendContact';
import { I18nProvider } from '../i18n/I18nProvider';

vi.mock('../lib/sendContact', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, sendContact: vi.fn() };
});

function renderContact() {
  return render(
    <I18nProvider initialLanguage="en">
      <Contact />
    </I18nProvider>,
  );
}

function fillValidForm() {
  fireEvent.change(screen.getByLabelText(/^name/i), {
    target: { value: 'Anouer Chouikh' },
  });
  fireEvent.change(screen.getByLabelText(/^email/i), {
    target: { value: 'anouer@example.com' },
  });
  fireEvent.change(screen.getByLabelText(/^category/i), {
    target: { value: 'field-notes' },
  });
  fireEvent.change(screen.getByLabelText(/^subject/i), {
    target: { value: 'A question about the project' },
  });
  fireEvent.change(screen.getByLabelText(/^message/i), {
    target: { value: 'Hello, I would like to discuss a project.' },
  });
}

describe('Contact', () => {
  beforeEach(() => {
    sendContact.mockReset();
  });

  it('labels every field and marks the required ones', () => {
    renderContact();

    expect(screen.getByLabelText(/^name/i)).toBeRequired();
    expect(screen.getByLabelText(/^email/i)).toBeRequired();
    expect(screen.getByLabelText(/^category/i)).toBeRequired();
    expect(screen.getByLabelText(/^subject/i)).toBeRequired();
    expect(screen.getByLabelText(/^message/i)).toBeRequired();
    expect(screen.getByRole('heading', { level: 2, name: 'Send a message' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Flights & safety' })).toBeInTheDocument();
  });

  it('moves focus to the first invalid field and describes the error', () => {
    renderContact();

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    const nameInput = screen.getByLabelText(/^name/i);
    expect(document.activeElement).toBe(nameInput);
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAttribute('aria-describedby', 'contact-name-error');
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
    expect(screen.getByText('Choose a topic.')).toBeInTheDocument();
    expect(screen.getByText('Subject is required.')).toBeInTheDocument();
    expect(sendContact).not.toHaveBeenCalled();
  });

  it('validates a single field inline on blur and clears it once fixed', () => {
    renderContact();

    const email = screen.getByLabelText(/^email/i);
    fireEvent.change(email, { target: { value: 'not-an-email' } });
    fireEvent.blur(email);

    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Valid email must contain an "@" and a domain.')).toBeInTheDocument();

    fireEvent.change(email, { target: { value: 'anouer@example.com' } });
    expect(email).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByText('Valid email must contain an "@" and a domain.')).not.toBeInTheDocument();
  });

  it('shows the success state, focuses it, resets the form and sends the new fields', async () => {
    sendContact.mockResolvedValue({ ok: true });
    renderContact();

    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Message sent — thank you!');
    expect(document.activeElement).toBe(status);
    expect(sendContact).toHaveBeenCalledWith(
      expect.objectContaining({
        from_name: 'Anouer Chouikh',
        from_email: 'anouer@example.com',
        category: 'field-notes',
        subject: 'A question about the project',
      }),
    );
    expect(screen.getByLabelText(/^name/i)).toHaveValue('');
    expect(screen.getByLabelText(/^category/i)).toHaveValue('');
  });

  it('shows a clear error state for provider failures and rate limits', async () => {
    sendContact.mockRejectedValueOnce(new ContactError('failed', { status: 502 }));
    renderContact();

    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Send failed');

    sendContact.mockRejectedValueOnce(new ContactError('rate-limited', { status: 429 }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Too many messages sent');
    });
  });

  it('reports an unreachable server without leaving the button stuck busy', async () => {
    sendContact.mockRejectedValueOnce(new ContactError('offline'));
    renderContact();

    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server');
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('aria-disabled', 'false');
  });
});
