import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { STORAGE_KEYS, THEMES } from '../constants/theme';

const wrapper = ({ children }) => <ThemeProvider>{children}</ThemeProvider>;

describe('ThemeProvider', () => {
  it('toggles the root attribute and persists the choice', () => {
    document.documentElement.dataset.theme = THEMES.dark;
    const { result } = renderHook(() => useTheme(), { wrapper });

    expect(result.current.theme).toBe(THEMES.dark);
    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe(THEMES.light);
    expect(document.documentElement.dataset.theme).toBe(THEMES.light);
    expect(window.localStorage.getItem(STORAGE_KEYS.theme)).toBe(THEMES.light);

    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe(THEMES.dark);
  });
});
