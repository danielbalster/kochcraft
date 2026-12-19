import { useCallback, useEffect, useState } from 'react';
import { getSetting, setSetting } from './db';

export type Theme = 'light' | 'dark';
const THEME_CACHE_KEY = 'dc-theme';

function systemTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function cachedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_CACHE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#12100e' : '#1f5c4a');
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => cachedTheme() ?? systemTheme());

  useEffect(() => {
    let active = true;
    getSetting<Theme | null>('theme', null).then((saved) => {
      if (!active) return;
      const resolved = saved === 'light' || saved === 'dark' ? saved : systemTheme();
      setThemeState(resolved);
      applyTheme(resolved);
      if (saved === 'light' || saved === 'dark') {
        try {
          localStorage.setItem(THEME_CACHE_KEY, saved);
        } catch {
          /* theme is still stored in IndexedDB */
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_CACHE_KEY, next);
      } catch {
        /* theme is still stored in IndexedDB */
      }
      void setSetting('theme', next);
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
