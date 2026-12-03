import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { getStorageItem, setStorageItem } from '@/lib/storage';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  card: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  badgeRentBg: string;
  badgeRentText: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  tabBarBg: string;
  heartActive: string;
}

const LIGHT_COLORS: ThemeColors = {
  background: '#F8FAFB',
  card: '#FFFFFF',
  surfaceMuted: '#EFF4F6',
  border: '#E2E9EC',
  text: '#0F172A',
  textMuted: '#64748B',
  primary: '#059669',
  primarySoft: '#ECFDF5',
  primaryText: '#FFFFFF',
  badgeRentBg: '#0F172A',
  badgeRentText: '#FFFFFF',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  tabBarBg: '#FFFFFF',
  heartActive: '#F43F5E',
};

const DARK_COLORS: ThemeColors = {
  background: '#0B1114',
  card: '#141D22',
  surfaceMuted: '#1C272D',
  border: '#26353D',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  primary: '#10B981',
  primarySoft: '#064E3B',
  primaryText: '#022C22',
  badgeRentBg: '#334155',
  badgeRentText: '#F8FAFC',
  danger: '#F87171',
  dangerSoft: '#3F1518',
  warning: '#FBBF24',
  warningSoft: '#3A2B0A',
  tabBarBg: '#10181C',
  heartActive: '#FB7185',
};

const THEME_KEY = 'shwehome_mobile_theme';

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  colors: ThemeColors;
  setPreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('light');

  useEffect(() => {
    void getStorageItem(THEME_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setPreferenceState(stored);
      }
    });
  }, []);

  const resolvedTheme: ResolvedTheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void setStorageItem(THEME_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemePreference = resolvedTheme === 'dark' ? 'light' : 'dark';
    setPreferenceState(next);
    void setStorageItem(THEME_KEY, next);
  }, [resolvedTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      isDark: resolvedTheme === 'dark',
      colors: resolvedTheme === 'dark' ? DARK_COLORS : LIGHT_COLORS,
      setPreference,
      toggleTheme,
    }),
    [preference, resolvedTheme, setPreference, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside <AppThemeProvider>');
  }
  return ctx;
}
