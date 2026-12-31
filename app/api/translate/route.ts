import { NextResponse } from 'next/server';
import { TRANSLATION_LANGUAGES } from '@/lib/translation';

export async function POST(request: Request) {
  let payload: { language?: unknown; texts?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid-json' }, { status: 400 });
  }

  const language = String(payload.language || '');
  if (!TRANSLATION_LANGUAGES.some(item => item.code === language && item.code !== 'en')) {
    return NextResponse.json({ error: 'invalid-language' }, { status: 400 });
  }
  if (!Array.isArray(payload.texts)) {
    return NextResponse.json({ error: 'texts-required' }, { status: 400 });
  }

  const texts = payload.texts
    .filter((value): value is string => typeof value === 'string')
    .map(value => value.trim())
    .filter(value => value && value.length <= 500)
    .slice(0, 40);

  try {
    const translations = [];
    for (const text of texts) {
      const url = new URL('https://api.mymemory.translated.net/get');
      url.searchParams.set('q', text);
      url.searchParams.set('langpair', `en|${language}`);
      const response = await fetch(url, { next: { revalidate: 86400 } });
      if (!response.ok) throw new Error(`Translation service returned ${response.status}`);
      const data = await response.json();
      const translated = data?.responseData?.translatedText;
      if (typeof translated !== 'string' || !translated.trim() || Number(data?.responseStatus) >= 400) {
        throw new Error('Translation service returned an invalid response');
      }
      translations.push(translated);
    }
    return NextResponse.json({ translations });
  } catch (error) {
    console.error('Translation request failed:', error);
    return NextResponse.json({ error: 'translation-unavailable' }, { status: 502 });
  }
}
