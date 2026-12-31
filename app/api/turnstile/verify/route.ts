import { NextResponse } from 'next/server';
import { verifyTurnstileToken } from '@/lib/turnstile';

export async function POST(request: Request) {
  let token: unknown;
  let action: unknown;
  try {
    ({ token, action } = await request.json());
  } catch {
    return NextResponse.json({ error: 'invalid-json' }, { status: 400 });
  }

  const expectedAction = typeof action === 'string' && ['login', 'signup'].includes(action) ? action : '';
  if (!expectedAction) {
    return NextResponse.json({ error: 'invalid-action' }, { status: 400 });
  }
  try {
    const result = await verifyTurnstileToken(token, request.headers.get('cf-connecting-ip'), expectedAction);
    if (!result.success) {
      return NextResponse.json({ error: 'verification-failed', codes: result.error_codes ?? [] }, { status: 403 });
    }
    return NextResponse.json({ ok: true, hostname: result.hostname });
  } catch (error) {
    console.error('Turnstile authentication verification failed:', error);
    return NextResponse.json({ error: 'verification-unavailable' }, { status: 503 });
  }
}
