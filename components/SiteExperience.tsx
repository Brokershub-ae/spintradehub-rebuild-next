'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readCompareProducts } from '@/lib/product-compare';
import { readPreferences, savePreferences, type SiteCurrency, type SiteLanguage, type SiteTheme } from '@/lib/site-preferences';
import { trackEvent } from '@/lib/web-analytics';
import { usePathname } from 'next/navigation';
import { applyGoogleLanguage, initializeDynamicTranslation, initializeGoogleTranslation, isRtlLanguage, setTranslationCookies, TRANSLATION_LANGUAGES } from '@/lib/translation';

export default function SiteExperience() {
  const pathname = usePathname();
  const staticRoutes = new Set([
    '/', '/about', '/accessibility', '/analytics', '/brand-partners', '/chatbot', '/compare', '/contact', '/create-post',
    '/dashboard', '/documents', '/faq', '/features', '/feed', '/login', '/messages', '/network',
    '/notifications', '/orders', '/profile', '/quote', '/reviews', '/seller-dashboard', '/settings', '/signup',
    '/terms', '/wishlist',
  ]);
  const isProductPage = Boolean(pathname && /^\/[^/]+$/.test(pathname) && !staticRoutes.has(pathname));
  const [language, setLanguage] = useState<SiteLanguage>('en');
  const [theme, setTheme] = useState<SiteTheme>('light');
  const [currency, setCurrency] = useState<SiteCurrency>('AED');
  const [cookieConsent, setCookieConsent] = useState(true);
  const [compareCount, setCompareCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const preferences = readPreferences();
    setLanguage(preferences.language);
    setTheme(preferences.theme);
    setCurrency(preferences.currency);
    savePreferences(preferences);
    document.documentElement.lang = preferences.language;
    document.documentElement.dir = isRtlLanguage(preferences.language) ? 'rtl' : 'ltr';
    setTranslationCookies(preferences.language);
    document.body.dataset.theme = preferences.theme;
    setCookieConsent(window.localStorage.getItem('sth-cookie-consent') === 'accepted');
    setCompareCount(readCompareProducts().length);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);

    const updateCompare = () => setCompareCount(readCompareProducts().length);
    window.addEventListener('sth:compare', updateCompare);
    return () => window.removeEventListener('sth:compare', updateCompare);
  }, []);

  useEffect(() => {
    if (language === 'en') {
      document.documentElement.classList.remove('translated-ltr', 'translated-rtl');
      document.body.classList.remove('translated-ltr', 'translated-rtl');
      return;
    }
    initializeGoogleTranslation();
    applyGoogleLanguage(language);
    initializeDynamicTranslation(language);
  }, [pathname, language]);

  const update = (next: { language?: SiteLanguage; theme?: SiteTheme; currency?: SiteCurrency }) => {
    const preferences = { language: next.language ?? language, theme: next.theme ?? theme, currency: next.currency ?? currency };
    setLanguage(preferences.language);
    setTheme(preferences.theme);
    setCurrency(preferences.currency);
    document.documentElement.lang = preferences.language;
    document.documentElement.dir = isRtlLanguage(preferences.language) ? 'rtl' : 'ltr';
    setTranslationCookies(preferences.language);
    document.body.dataset.theme = preferences.theme;
    savePreferences(preferences);
    trackEvent('preference_changed', JSON.stringify(preferences));
    if (next.language && next.language !== language) window.setTimeout(() => window.location.reload(), 80);
  };

  return (
    <>
      <div id="google_translate_host" aria-hidden="true" />
      {pathname !== '/quote' && !isProductPage && <Link className="quick-quote-button" href="/quote">＋ Quick quote</Link>}
      <button className="site-tools-button" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        ⚙️ <span>Display</span>
      </button>
      {open && (
        <aside className="site-tools-panel" aria-label="Website preferences">
          <strong>Website preferences</strong>
          <label>
            Website translation
            <select value={language} onChange={event => update({ language: event.target.value as SiteLanguage })}>
              {TRANSLATION_LANGUAGES.map(option => <option key={option.code} value={option.code}>{option.label}</option>)}
            </select>
          </label>
          <label>
            Appearance
            <select value={theme} onChange={event => update({ theme: event.target.value as SiteTheme })}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label>
            Price display
            <select value={currency} onChange={event => update({ currency: event.target.value as SiteCurrency })}>
              <option value="AED">AED</option>
              <option value="USD">USD reference</option>
            </select>
          </label>
          <small>USD uses an indicative conversion. Supplier quotations remain authoritative.</small>
          <Link href="/compare" onClick={() => setOpen(false)}>Compare products ({compareCount}/4)</Link>
          <Link href="/accessibility" onClick={() => setOpen(false)}>WCAG accessibility statement</Link>
        </aside>
      )}
      {!cookieConsent && (
        <div className="cookie-consent" role="dialog" aria-label="Cookie preferences">
          <p>We use essential browser storage for sign-in, saved products, preferences and analytics on this device.</p>
          <div>
            <Link href="/terms">Privacy & terms</Link>
            <button type="button" onClick={() => {
              window.localStorage.setItem('sth-cookie-consent', 'accepted');
              setCookieConsent(true);
              trackEvent('cookie_consent', 'accepted');
            }}>Accept</button>
          </div>
        </div>
      )}
    </>
  );
}
