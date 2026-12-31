import type { SiteLanguage } from './site-preferences';

export type TranslationOption = {
  code: SiteLanguage;
  label: string;
  rtl?: boolean;
};

export const TRANSLATION_LANGUAGES: TranslationOption[] = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ur', label: 'اردو', rtl: true },
  { code: 'bn', label: 'বাংলা' },
  { code: 'fa', label: 'فارسی', rtl: true },
  { code: 'tr', label: 'Türkçe' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
  { code: 'pt', label: 'Português' },
  { code: 'it', label: 'Italiano' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'ru', label: 'Русский' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'th', label: 'ไทย' },
  { code: 'ms', label: 'Bahasa Melayu' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'mr', label: 'मराठी' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'sw', label: 'Kiswahili' },
  { code: 'uk', label: 'Українська' },
  { code: 'pl', label: 'Polski' },
  { code: 'ro', label: 'Română' },
  { code: 'el', label: 'Ελληνικά' },
  { code: 'he', label: 'עברית', rtl: true },
  { code: 'cs', label: 'Čeština' },
  { code: 'sv', label: 'Svenska' },
  { code: 'no', label: 'Norsk' },
  { code: 'da', label: 'Dansk' },
  { code: 'fi', label: 'Suomi' },
  { code: 'hu', label: 'Magyar' },
];

export const TRANSLATION_CODES = TRANSLATION_LANGUAGES.map(language => language.code).join(',');

export function isRtlLanguage(language: SiteLanguage) {
  return Boolean(TRANSLATION_LANGUAGES.find(item => item.code === language)?.rtl);
}

export function readTranslationCookie(): SiteLanguage | undefined {
  const values = document.cookie.split(';').map(part => part.trim()).filter(part => part.startsWith('googtrans='));
  for (let index = values.length - 1; index >= 0; index--) {
    const code = values[index].split('=').slice(1).join('=').split('/').filter(Boolean).pop();
    if (TRANSLATION_LANGUAGES.some(language => language.code === code)) return code as SiteLanguage;
  }
  return undefined;
}

export function setTranslationCookies(language: SiteLanguage) {
  const value = `/en/${language}`;
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = 'googtrans=;path=/;max-age=0;SameSite=Lax';
  document.cookie = 'googtrans=;path=/;domain=.spintradehub.com;max-age=0;SameSite=Lax';
  try {
    document.cookie = `googtrans=;domain=${window.location.hostname};path=/;max-age=0;SameSite=Lax`;
  } catch {
    // Host-only cleanup remains in place when domain cookies are unavailable.
  }
  document.cookie = `googtrans=${value};path=/;expires=${expires};SameSite=Lax`;
  try {
    document.cookie = `googtrans=${value};domain=${window.location.hostname};path=/;expires=${expires};SameSite=Lax`;
  } catch {
    // The path cookie remains authoritative if a browser rejects a domain cookie.
  }
}

export function applyGoogleLanguage(language: SiteLanguage) {
  let attempts = 0;
  const apply = () => {
    const select = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (!select) {
      if (attempts++ < 8) window.setTimeout(apply, 350);
      return;
    }
    if (select.value === language) return;
    select.value = language;
    select.dispatchEvent(new Event('change'));
  };
  window.setTimeout(apply, 100);
}

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement: new (options: Record<string, unknown>, id: string) => unknown;
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

export function initializeGoogleTranslation() {
  if (!document.getElementById('google_translate_host')) return;
  if (window.google?.translate?.TranslateElement) {
    new window.google.translate.TranslateElement(
      { pageLanguage: 'en', includedLanguages: TRANSLATION_CODES, autoDisplay: false },
      'google_translate_host'
    );
    applyGoogleLanguage(readTranslationCookie() || (window.localStorage.getItem('sth-language') as SiteLanguage) || 'en');
    return;
  }
  if (document.getElementById('google-translate-script')) return;
  window.googleTranslateElementInit = initializeGoogleTranslation;
  const script = document.createElement('script');
  script.id = 'google-translate-script';
  script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  script.async = true;
  document.head.appendChild(script);
}
