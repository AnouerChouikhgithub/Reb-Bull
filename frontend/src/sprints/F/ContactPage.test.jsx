import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ContactPage from './ContactPage';
import { I18nProvider } from '../../i18n/I18nProvider';

function renderPage() {
  return render(
    <I18nProvider initialLanguage="en">
      <ContactPage />
    </I18nProvider>,
  );
}

describe('ContactPage', () => {
  it('labels the page as an unofficial student project', () => {
    renderPage();

    const notices = screen.getAllByText(/Unofficial student project — not affiliated with Red Bull/);
    expect(notices.length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Your message goes to the student team behind this site/),
    ).toBeInTheDocument();
  });

  it('shows the short FAQ filtered by the chosen category and syncs the form', () => {
    renderPage();

    expect(document.querySelectorAll('.se-faq__item')).toHaveLength(8);

    fireEvent.click(screen.getByRole('button', { name: /Flights & safety/i }));

    expect(document.querySelectorAll('.se-faq__item')).toHaveLength(2);
    expect(screen.getByText('Do you offer flight training?')).toBeInTheDocument();
    expect(screen.queryByText('Can I suggest a story?')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^category/i)).toHaveValue('flights');

    fireEvent.click(screen.getByRole('button', { name: 'Show all topics' }));

    expect(document.querySelectorAll('.se-faq__item')).toHaveLength(8);
    expect(screen.getByLabelText(/^category/i)).toHaveValue('');
  });
});
