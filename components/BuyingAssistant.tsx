'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { trackEvent } from '@/lib/web-analytics';

const categories = ['Bearings', 'V-Belts', 'Grease', 'Lubricants', 'Machinery', 'Accessories'];
const SAVED_SEARCHES_KEY = 'sth-guided-searches';

export default function BuyingAssistant() {
  const [category, setCategory] = useState('Bearings');
  const [keyword, setKeyword] = useState('');
  const [country, setCountry] = useState('');
  const [open, setOpen] = useState(false);
  const [savedSearches, setSavedSearches] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(SAVED_SEARCHES_KEY) || '[]');
      if (Array.isArray(saved)) setSavedSearches(saved.slice(0, 4));
    } catch {
      setSavedSearches([]);
    }
  }, []);
  const href = useMemo(() => {
    const params = new URLSearchParams();
    params.set('category', category);
    if (keyword.trim()) params.set('search', keyword.trim());
    if (country.trim()) params.set('country', country.trim());
    return `/feed?${params.toString()}`;
  }, [category, keyword, country]);
  const saveSearch = () => {
    const next = [href, ...savedSearches.filter(item => item !== href)].slice(0, 4);
    setSavedSearches(next);
    window.localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(next));
  };

  return (
    <section className="buying-assistant" aria-labelledby="buying-assistant-title">
      <button type="button" className="assistant-trigger" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">🧭</span>
        <span><strong>Need help finding the right product?</strong><small>Build a precise marketplace search in 30 seconds.</small></span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="assistant-content">
          <div>
            <p className="assistant-kicker">Guided product finder</p>
            <h2 id="buying-assistant-title">What does your business need?</h2>
          </div>
          <label>
            1. Category
            <select value={category} onChange={event => setCategory(event.target.value)}>
              {categories.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            2. Brand, model or specification
            <input value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Example: KYK 6205, NLGI 3" />
          </label>
          <label>
            3. Preferred country <span>(optional)</span>
            <input value={country} onChange={event => setCountry(event.target.value)} placeholder="Example: UAE, India, China" />
          </label>
          <Link href={href} onClick={() => {
            saveSearch();
            trackEvent('guided_search', `${category}|${keyword}|${country}`);
          }}>
            Show matching products →
          </Link>
          {savedSearches.length > 0 && (
            <div className="saved-search-shortcuts">
              <strong>Recent search shortcuts</strong>
              <div>{savedSearches.map(search => <Link key={search} href={search}>{decodeURIComponent(search.replace('/feed?', '').replace(/&/g, ' · '))}</Link>)}</div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
