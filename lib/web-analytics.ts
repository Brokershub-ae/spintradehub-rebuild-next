type AnalyticsEvent = {
  name: string;
  value?: string;
  timestamp: number;
};

const KEY = 'sth-web-analytics';

export function trackEvent(name: string, value?: string) {
  if (typeof window === 'undefined') return;
  try {
    const events = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    const next = [...(Array.isArray(events) ? events : []), { name, value, timestamp: Date.now() }].slice(-500);
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('sth:analytics'));
  } catch (error) {
    console.warn('Unable to record analytics event:', error);
  }
}

export function readAnalytics(): AnalyticsEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const events = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    return Array.isArray(events) ? events : [];
  } catch {
    return [];
  }
}
