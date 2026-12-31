const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type TurnstileVerification = {
  success: boolean;
  hostname?: string;
  action?: string;
  cdata?: string;
  error_codes?: string[];
};

export async function verifyTurnstileToken(
  token: unknown,
  remoteIp?: string | null,
  expectedAction?: string,
): Promise<TurnstileVerification> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    throw new Error('TURNSTILE_SECRET_KEY is not configured');
  }

  const responseToken = typeof token === 'string' ? token.trim() : '';
  if (!responseToken) {
    return { success: false, error_codes: ['missing-input-response'] };
  }

  const body = new URLSearchParams({
    secret,
    response: responseToken,
    ...(remoteIp ? { remoteip: remoteIp } : {}),
  });
  const response = await fetch(VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Turnstile verification failed with status ${response.status}`);
  }

  const result: TurnstileVerification = await response.json();
  if (!result.success) return result;
  if (expectedAction && result.action !== expectedAction) {
    return { success: false, error_codes: ['action-mismatch'] };
  }
  return result;
}
