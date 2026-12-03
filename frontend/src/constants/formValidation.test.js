import { describe, expect, it } from 'vitest';
import {
  CONTACT_CATEGORY_IDS,
  VALIDATION,
  isContactCategory,
} from './formValidation';

describe('shared contact validation', () => {
  it('publishes exactly four unique contact topics', () => {
    expect(CONTACT_CATEGORY_IDS).toHaveLength(4);
    expect(new Set(CONTACT_CATEGORY_IDS).size).toBe(4);
    for (const id of ['field-notes', 'flights', 'events', 'project']) {
      expect(isContactCategory(id), id).toBe(true);
    }
  });

  it('rejects unknown, empty and non-string topics', () => {
    for (const value of ['', 'unknown', 'FIELD-NOTES', null, undefined, 4]) {
      expect(isContactCategory(value), String(value)).toBe(false);
    }
  });

  it('keeps subject limits short enough for a summary line', () => {
    expect(VALIDATION.minSubjectLength).toBe(3);
    expect(VALIDATION.maxSubjectLength).toBe(120);
    expect(VALIDATION.minSubjectLength).toBeLessThan(VALIDATION.maxSubjectLength);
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
