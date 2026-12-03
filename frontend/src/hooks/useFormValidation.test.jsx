import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFormValidation } from './useFormValidation';

const valid = {
  name: 'Anouer Chouikh',
  email: 'anouer@example.com',
  category: 'field-notes',
  subject: 'A question about the project',
  message: 'Hello, I would like to discuss a robotics project.',
};

describe('useFormValidation', () => {
  it('accepts valid values', () => {
    const { result } = renderHook(() => useFormValidation());
    let isValid;
    act(() => {
      isValid = result.current.validate(valid);
    });
    expect(isValid).toBe(true);
    expect(result.current.errors).toEqual({});
  });

  it('returns translation keys for missing and malformed fields', () => {
    const { result } = renderHook(() => useFormValidation());
    act(() => {
      result.current.validate({
        name: 'Anouer123',
        email: 'invalid',
        category: 'unknown',
        subject: 'ab',
        message: 'x'.repeat(5001),
      });
    });

    expect(result.current.errors).toEqual({
      name: 'contact.nameLetters',
      email: 'contact.emailValid',
      category: 'contact.categoryValid',
      subject: 'contact.subjectTooShort',
      message: 'contact.messageTooLong',
    });
  });

  it('enforces the same name, email and subject length caps as the server', () => {
    const { result } = renderHook(() => useFormValidation());
    act(() => {
      result.current.validate({
        ...valid,
        name: 'a'.repeat(201),
        email: `${'a'.repeat(250)}@example.com`,
        subject: 'x'.repeat(121),
      });
    });

    expect(result.current.errors.name).toBe('contact.nameTooLong');
    expect(result.current.errors.email).toBe('contact.emailTooLong');
    expect(result.current.errors.subject).toBe('contact.subjectTooLong');
  });

  it('requires name, email, category, subject and message', () => {
    const { result } = renderHook(() => useFormValidation());
    act(() => {
      result.current.validate({
        name: '',
        email: '',
        category: '',
        subject: '',
        message: '',
      });
    });
    expect(result.current.errors).toEqual({
      name: 'contact.nameRequired',
      email: 'contact.emailRequired',
      category: 'contact.categoryRequired',
      subject: 'contact.subjectRequired',
      message: 'contact.messageRequired',
    });
  });

  it('validates one field without exposing errors for untouched fields', () => {
    const { result } = renderHook(() => useFormValidation());
    act(() => {
      result.current.validateField('email', { ...valid, email: 'bad' });
    });

    expect(result.current.errors).toEqual({ email: 'contact.emailValid' });

    act(() => {
      result.current.validateField('email', valid);
    });
    expect(result.current.errors).toEqual({});
  });
});
