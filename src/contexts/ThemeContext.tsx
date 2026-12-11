import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { UiLang } from '../types/kbyou';

interface ThemeContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  lang: UiLang;
  setLang: (next: UiLang) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem('kbyou_theme') === 'dark' ? 'dark' : 'light';
  });

  const [lang, setLangState] = useState<UiLang>(() => {
    if (typeof window === 'undefined') return 'en';
    return window.localStorage.getItem('kbyou_lang') === 'th' ? 'th' : 'en';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('kbyou_theme', theme);
  }, [theme]);

  const setLang = (next: UiLang) => {
    setLangState(next);
    window.localStorage.setItem('kbyou_lang', next);
  };

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
      lang,
      setLang,
    }),
    [theme, lang]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
