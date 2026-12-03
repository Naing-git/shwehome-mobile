import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TRANSLATIONS, type Lang, type TranslationKey } from '@/i18n/translations';
import { setMemoryLang } from '@/lib/api';
import { getStorageItem, setStorageItem } from '@/lib/storage';

const LANG_KEY = 'shwehome_mobile_lang';

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    void getStorageItem(LANG_KEY).then((stored) => {
      if (stored === 'my' || stored === 'en') {
        setMemoryLang(stored);
        setLangState(stored);
      }
    });
  }, []);

  const setLang = useCallback((next: Lang) => {
    setMemoryLang(next);
    setLangState(next);
    void setStorageItem(LANG_KEY, next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Lang = prev === 'en' ? 'my' : 'en';
      setMemoryLang(next);
      void setStorageItem(LANG_KEY, next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>): string => {
      const template: string = TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
      if (!vars) return template;
      return template.replace(/\{(\w+)\}/g, (_match, name: string) =>
        vars[name] !== undefined ? String(vars[name]) : `{${name}}`,
      );
    },
    [lang],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ lang, setLang, toggleLang, t }),
    [lang, setLang, toggleLang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside <I18nProvider>');
  }
  return ctx;
}
