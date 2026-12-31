'use client';

import { useEffect, useRef, useState } from 'react';
import { isRtlLanguage, readTranslationCookie, setTranslationCookies, TRANSLATION_LANGUAGES } from '@/lib/translation';
import { readPreferences, savePreferences, type SiteLanguage } from '@/lib/site-preferences';
import { trackEvent } from '@/lib/web-analytics';

export default function TranslateControl() {
  const [language, setLanguage] = useState<SiteLanguage>('en');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stored = readPreferences();
    const preference = readTranslationCookie() || stored.language;
    setLanguage(preference);
    savePreferences({ ...stored, language: preference });
    setTranslationCookies(preference);
    const close = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const selectLanguage = (next: SiteLanguage) => {
    const preferences = readPreferences();
    setLanguage(next);
    setLoading(true);
    const nextPreferences = { ...preferences, language: next };
    savePreferences(nextPreferences);
    setTranslationCookies(next);
    document.documentElement.lang = next;
    document.documentElement.dir = isRtlLanguage(next) ? 'rtl' : 'ltr';
    trackEvent('translate_language', next);
    window.setTimeout(() => window.location.reload(), 80);
  };

  const selected = TRANSLATION_LANGUAGES.find(item => item.code === language) || TRANSLATION_LANGUAGES[0];
  return (
    <div className="translateControl" ref={panelRef}>
      <button
        className="translateButton"
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen(value => !value)}
      >
        <span aria-hidden="true">🌐</span>
        <span>{language === 'en' ? 'Translate' : selected.label}</span>
      </button>
      {open && (
        <div className="translateMenu" role="dialog" aria-label="Choose website language">
          <div className="translateMenuHeader">
            <strong>Website language</strong>
            <span>{loading ? 'Applying…' : '40 languages'}</span>
          </div>
          <div className="translateOptions" role="listbox" aria-label="Available languages">
            {TRANSLATION_LANGUAGES.map(option => (
              <button
                key={option.code}
                type="button"
                role="option"
                aria-selected={language === option.code}
                disabled={loading}
                onClick={() => selectLanguage(option.code)}
              >
                {option.label}
                {language === option.code && <span aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
          <p>Interface, navigation and visible content are translated across the website. Seller-entered product text may reflect machine translation.</p>
        </div>
      )}
    </div>
  );
}
