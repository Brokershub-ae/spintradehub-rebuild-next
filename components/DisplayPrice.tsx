'use client';

import { useEffect, useState } from 'react';
import { formatPreferenceCurrency, readPreferences, type SiteCurrency } from '@/lib/site-preferences';

export default function DisplayPrice({ value, fallback = 'Request price' }: { value?: string | number; fallback?: string }) {
  const [currency, setCurrency] = useState<SiteCurrency>('AED');
  useEffect(() => {
    const load = (detail?: CustomEvent) => setCurrency(detail?.detail?.currency || readPreferences().currency);
    load();
    window.addEventListener('sth:preferences', load as EventListener);
    return () => window.removeEventListener('sth:preferences', load as EventListener);
  }, []);
  const numeric = String(value ?? '').replace(/[^0-9.-]/g, '');
  return <>{numeric ? formatPreferenceCurrency(numeric, currency) : fallback}</>;
}
