'use client';

import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

type Props = {
  action: string;
  onToken: (token: string) => void;
  resetKey?: number;
};

const SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAHLM4Ql26VlGinjY').trim();

export default function TurnstileWidget({ action, onToken, resetKey = 0 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [error, setError] = useState('');
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    let cancelled = false;
    setError('');

    const render = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      containerRef.current.replaceChildren();
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        action,
        theme: 'auto',
        language: document.documentElement.lang || 'auto',
        appearance: 'interaction-only',
        callback: (token: string) => onTokenRef.current(token),
        'expired-callback': () => onTokenRef.current(''),
        'error-callback': () => {
          onTokenRef.current('');
          setError('Security verification could not load. Refresh and try again.');
        },
      });
    };

    if (window.turnstile) {
      render();
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-spintradehub-turnstile]');
      if (existing) existing.addEventListener('load', render, { once: true });
      else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.spintradehubTurnstile = 'true';
        script.onload = render;
        script.onerror = () => setError('Security verification could not load. Check your connection and refresh.');
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) window.turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    };
  }, [action, resetKey]);

  return (
    <div className="turnstile-field" aria-label="Security verification">
      <div ref={containerRef} />
      {error && <p role="alert">{error}</p>}
      <small>Protected by Cloudflare Turnstile.</small>
    </div>
  );
}
