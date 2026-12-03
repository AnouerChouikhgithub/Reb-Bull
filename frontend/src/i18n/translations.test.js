import { describe, expect, it } from 'vitest';
import ar from './ar.json';
import en from './en.json';
import fr from './fr.json';

function flattenKeys(value, prefix = '') {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return child && typeof child === 'object'
      ? flattenKeys(child, path)
      : [path];
  });
}

describe('translation dictionaries', () => {
  it('contain identical key sets and no empty strings', () => {
    const english = flattenKeys(en).sort();
    expect(flattenKeys(fr).sort()).toEqual(english);
    expect(flattenKeys(ar).sort()).toEqual(english);

    for (const dictionary of [en, fr, ar]) {
      for (const key of english) {
        const value = key.split('.').reduce((current, part) => current?.[part], dictionary);
        expect(typeof value, key).toBe('string');
        expect(value.trim(), key).not.toBe('');
      }
    }
  });
});
