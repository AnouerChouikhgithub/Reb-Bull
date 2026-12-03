import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFormValidation } from './useFormValidation';

const valid = {
  name: 'Anouer Chouikh',
  email: 'anouer@example.com',
  phone: '+216 12 345 678',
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
        phone: '12',
        message: 'x'.repeat(5001),
      });
    });

    expect(result.current.errors).toEqual({
      name: 'contact.nameLetters',
      email: 'contact.emailValid',
      phone: 'contact.phoneValid',
      message: 'contact.messageTooLong',
    });
  });

  it('enforces the same name and email length caps as the server', () => {
    const { result } = renderHook(() => useFormValidation());
    act(() => {
      result.current.validate({
        ...valid,
        name: 'a'.repeat(201),
        email: `${'a'.repeat(250)}@example.com`,
      });
    });

    expect(result.current.errors.name).toBe('contact.nameTooLong');
    expect(result.current.errors.email).toBe('contact.emailTooLong');
  });

  it('requires name, email and message', () => {
    const { result } = renderHook(() => useFormValidation());
    act(() => {
      result.current.validate({ name: '', email: '', phone: '', message: '' });
    });
    expect(result.current.errors).toEqual({
      name: 'contact.nameRequired',
      email: 'contact.emailRequired',
      message: 'contact.messageRequired',
    });
  });
});
