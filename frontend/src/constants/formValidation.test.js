import { describe, expect, it } from 'vitest';
import { VALIDATION, isValidPhoneNumber, normalizePhoneNumber } from './formValidation';

describe('shared contact validation', () => {
  it('accepts reasonable international phone formats', () => {
    for (const phone of [
      '+216 12 345 678',
      '+33 6 12 34 56 78',
      '(216) 12 345 678',
      '12.345.678',
      '12345678',
    ]) {
      expect(isValidPhoneNumber(phone), phone).toBe(true);
    }
  });

  it('rejects malformed phones and implausible digit counts', () => {
    for (const phone of [
      'abc12345',
      '123456',
      '1234567890123456',
      '++21612345678',
      '(216 12345678',
      '216) 12345678',
      '12---345678',
      '',
    ]) {
      expect(isValidPhoneNumber(phone), phone).toBe(false);
    }
  });

  it('trims phone input without reformatting it', () => {
    expect(normalizePhoneNumber('  +216 12 345 678  ')).toBe('+216 12 345 678');
  });

  it('keeps server and browser length limits identical', () => {
    expect(VALIDATION.maxNameLength).toBe(200);
    expect(VALIDATION.maxEmailLength).toBe(254);
    expect(VALIDATION.maxMessageLength).toBe(5000);
    expect(VALIDATION.maxRequestBodyBytes).toBe(16 * 1024);
    expect(VALIDATION.namePattern.test('Anouer Chouikh')).toBe(true);
    expect(VALIDATION.namePattern.test('أنور شويخ')).toBe(true);
    expect(VALIDATION.namePattern.test('Anouer123')).toBe(false);
    expect(VALIDATION.emailPattern.test('anouer@example.com')).toBe(true);
    expect(VALIDATION.emailPattern.test('not-an-email')).toBe(false);
  });
});
