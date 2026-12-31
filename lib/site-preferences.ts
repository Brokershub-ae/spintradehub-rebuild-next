export type SiteLanguage =
  | 'en' | 'ar' | 'hi' | 'ur' | 'bn' | 'fa' | 'tr' | 'fr' | 'de' | 'es' | 'pt' | 'it'
  | 'nl' | 'ru' | 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'id' | 'vi' | 'th' | 'ms'
  | 'ta' | 'te' | 'ml' | 'mr' | 'gu' | 'pa' | 'sw' | 'uk' | 'pl' | 'ro' | 'el'
  | 'he' | 'cs' | 'sv' | 'no' | 'da' | 'fi' | 'hu';
export type SiteTheme = 'light' | 'dark';
export type SiteCurrency = 'AED' | 'USD';

const LANGUAGE_KEY = 'sth-language';
const THEME_KEY = 'sth-theme';
const CURRENCY_KEY = 'sth-currency';

function readValue<T extends string>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    return (window.localStorage.getItem(key) as T) || fallback;
  } catch {
    return fallback;
  }
}

function writeValue(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    console.warn(`Unable to save ${key}:`, error);
  }
}

export function readPreferences() {
  return {
    language: readValue<SiteLanguage>(LANGUAGE_KEY, 'en'),
    theme: readValue<SiteTheme>(THEME_KEY, 'light'),
    currency: readValue<SiteCurrency>(CURRENCY_KEY, 'AED'),
  };
}

export function savePreferences(preferences: {
  language: SiteLanguage;
  theme: SiteTheme;
  currency: SiteCurrency;
}) {
  writeValue(LANGUAGE_KEY, preferences.language);
  writeValue(THEME_KEY, preferences.theme);
  writeValue(CURRENCY_KEY, preferences.currency);
  window.dispatchEvent(new CustomEvent('sth:preferences', { detail: preferences }));
}

export function formatPreferenceCurrency(value: string | number, currency: SiteCurrency) {
  const number = Number(String(value).replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(number) || number === 0) return typeof value === 'string' ? value : '';
  const rates: Record<SiteCurrency, number> = { AED: 1, USD: 0.2723 };
  return new Intl.NumberFormat(currency === 'AED' ? 'en-AE' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(number * rates[currency]);
}
