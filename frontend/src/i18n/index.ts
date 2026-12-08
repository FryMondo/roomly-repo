import { en } from './locales/en';
import { uk } from './locales/uk';

export type Locale = 'uk' | 'en';

type DeepString<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>;
};

export type Dictionary = DeepString<typeof uk>;

export const LOCALE_STORAGE_KEY = 'roomly_locale_v1';

export const DICTIONARIES: Record<Locale, Dictionary> = {
  uk,
  en,
};

export { en, uk };

function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'uk';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return raw === 'en' || raw === 'uk' ? raw : 'uk';
  } catch {
    return 'uk';
  }
}

let activeLocale: Locale = readInitialLocale();

export function getCurrentLocale(): Locale {
  return activeLocale;
}

export function setCurrentLocale(locale: Locale): void {
  activeLocale = locale;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }
}

export function getDictionary(locale: Locale = activeLocale): Dictionary {
  return DICTIONARIES[locale];
}

export function interpolate(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}
