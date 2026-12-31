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
  const hostname = window.location.hostname;
  const rootDomain = hostname.replace(/^www\./, '');
  const scopes = [
    '',
    `domain=${hostname}`,
    `domain=.${hostname}`,
    `domain=${rootDomain}`,
    `domain=.${rootDomain}`,
  ];
  scopes.forEach(scope => {
    const suffix = scope ? `;${scope}` : '';
    document.cookie = `googtrans=;path=/;max-age=0${suffix};SameSite=Lax`;
  });
  scopes.forEach(scope => {
    const suffix = scope ? `;${scope}` : '';
    document.cookie = `googtrans=${value};path=/${suffix};SameSite=Lax`;
  });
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
    applyGoogleLanguage((window.localStorage.getItem('sth-language') as SiteLanguage) || 'en');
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

const translatedNodes = new WeakSet<Text>();
const translatedElements = new WeakSet<Element>();
let observer: MutationObserver | null = null;
let translateTimer: number | null = null;

function translationCache(language: SiteLanguage): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(`sth-translations:${language}`) || '{}');
  } catch {
    return {};
  }
}

async function translateDynamicContent(language: SiteLanguage) {
  if (language === 'en' || !document.body) return;
  const textNodes: Text[] = [];
  const values: string[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const text = node as Text;
    const value = text.nodeValue?.trim();
    const parent = text.parentElement;
    if (!value || value.length > 500 || !/[A-Za-z]{2,}/.test(value) || translatedNodes.has(text)) continue;
    if (!parent || parent.closest('.translateControl, #google_translate_host, .notranslate, script, style, noscript, font')) continue;
    textNodes.push(text);
    values.push(value);
  }

  const elements = Array.from(document.querySelectorAll<HTMLElement>('[aria-label], [title], [placeholder], [alt]'))
    .filter(element => !translatedElements.has(element) && !element.closest('.translateControl, #google_translate_host, .notranslate'))
    .slice(0, 20);
  const attributes: Array<{ element: HTMLElement; name: string; value: string }> = [];
  elements.forEach(element => {
    ['aria-label', 'title', 'placeholder', 'alt'].forEach(name => {
      const value = element.getAttribute(name)?.trim();
      if (value && /[A-Za-z]{2,}/.test(value)) attributes.push({ element, name, value });
    });
  });
  attributes.forEach(item => values.push(item.value));

  const unique = Array.from(new Set(values)).slice(0, 40);
  if (!unique.length) return;
  const cache = translationCache(language);
  const missing = unique.filter(value => !cache[value]);
  if (missing.length) {
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, texts: missing }),
      });
      if (!response.ok) throw new Error('Dynamic translation unavailable');
      const data = await response.json();
      missing.forEach((value, index) => {
        if (typeof data.translations?.[index] === 'string') cache[value] = data.translations[index];
      });
      window.localStorage.setItem(`sth-translations:${language}`, JSON.stringify(cache));
    } catch (error) {
      console.warn('Dynamic translation skipped:', error);
      return;
    }
  }

  textNodes.forEach(text => {
    const original = text.nodeValue?.trim();
    if (!original || !cache[original]) return;
    text.nodeValue = text.nodeValue?.replace(original, cache[original]) || cache[original];
    translatedNodes.add(text);
  });
  attributes.forEach(item => {
    if (cache[item.value]) item.element.setAttribute(item.name, cache[item.value]);
  });
  elements.forEach(element => translatedElements.add(element));
}

export function initializeDynamicTranslation(language: SiteLanguage) {
  observer?.disconnect();
  if (language === 'en') return;
  const schedule = () => {
    if (translateTimer) window.clearTimeout(translateTimer);
    translateTimer = window.setTimeout(() => void translateDynamicContent(language), 1200);
  };
  observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  schedule();
}
