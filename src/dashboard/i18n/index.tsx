import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { FeeType } from '../fees-data.ts';
import { en } from './locales/en.ts';
import { ar, es, hi, pt, zh } from './locales/group-1.ts';
import { bn, de, fr, ja, ru } from './locales/group-2.ts';
import { id, it, ko, tr, vi } from './locales/group-3.ts';
import { nl, pl, th, ur } from './locales/group-4.ts';
import { SUPPORTED_LANGUAGES, type LanguageCode, type LanguageMeta, type Translations } from './types.ts';

export { SUPPORTED_LANGUAGES, type LanguageCode, type LanguageMeta, type Translations };

const STORAGE_KEY = 'products-additional-fees:dashboard-lang';

const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en,
  zh,
  es,
  hi,
  ar,
  pt,
  bn,
  ru,
  ja,
  fr,
  de,
  ko,
  tr,
  it,
  vi,
  id,
  pl,
  nl,
  th,
  ur,
};

function isSupportedLanguage(value: string | null | undefined): value is LanguageCode {
  return !!value && value in TRANSLATIONS;
}

function detectInitialLanguage(): LanguageCode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(stored)) return stored;
  } catch {
    // Ignore storage access errors (e.g. sandboxed iframes).
  }

  try {
    const browserLangs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const raw of browserLangs) {
      if (!raw) continue;
      const base = raw.toLowerCase().split('-')[0];
      if (isSupportedLanguage(base)) return base;
    }
  } catch {
    // Ignore navigator access errors.
  }

  return 'en';
}

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}

interface I18nContextValue {
  language: LanguageCode;
  languageMeta: LanguageMeta;
  dir: 'ltr' | 'rtl';
  setLanguage: (code: LanguageCode) => void;
  t: Translations;
  tf: (key: Exclude<keyof Translations, 'categories' | 'options'>, vars: Record<string, string | number>) => string;
  feeCategoryTitle: (categoryId: string, fallback: string) => string;
  feeOptionLabel: (optionId: string, fallback: string) => string;
  formatFeeValue: (type: FeeType, value: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => detectInitialLanguage());

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const t = TRANSLATIONS[language] ?? en;
    const languageMeta =
      SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];

    return {
      language,
      languageMeta,
      dir: languageMeta.dir,
      setLanguage,
      t,
      tf: (key, vars) => interpolate(t[key], vars),
      feeCategoryTitle: (categoryId, fallback) => t.categories[categoryId] ?? fallback,
      feeOptionLabel: (optionId, fallback) => t.options[optionId] ?? fallback,
      formatFeeValue: (type, feeValue) => {
        if (type === 'PERCENTAGE') return `${feeValue}%`;
        if (type === 'PER_ITEM') return interpolate(t.feePerItemSuffix, { value: feeValue });
        return `$${feeValue}`;
      },
    };
  }, [language, setLanguage]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
