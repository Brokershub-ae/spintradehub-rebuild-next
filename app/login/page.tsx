'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@/lib/firebase-service';
import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';
import TurnstileWidget from '@/components/TurnstileWidget';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginAttempted, setLoginAttempted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [challengeKey, setChallengeKey] = useState(0);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const returnUrl = () => {
    if (typeof window === 'undefined') return '/';
    const next = new URLSearchParams(window.location.search).get('next') || '/';
    return next.startsWith('/') && !next.startsWith('//') ? next : '/';
  };

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(returnUrl());
    }
  }, [user, authLoading, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (!turnstileToken) throw new Error('Complete the security verification');
      const verification = await fetch('/api/turnstile/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: turnstileToken, action: 'login' }),
      });
      if (!verification.ok) throw new Error('Security verification expired. Please try again.');
      await authService.login(email, password);
      setLoginAttempted(true);
    } catch (err: any) {
      setError(err.message || 'Login failed');
      setLoading(false);
      setTurnstileToken('');
      setChallengeKey(key => key + 1);
    }
  };

  const handlePasswordReset = async () => {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Enter your email address, then request a password reset.');
      return;
    }
    try {
      if (!turnstileToken) throw new Error('Complete the security verification first.');
      const verification = await fetch('/api/turnstile/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: turnstileToken, action: 'login' }),
      });
      if (!verification.ok) throw new Error('Security verification expired. Please try again.');
      await authService.resetPassword(email.trim());
      setNotice('Password reset email sent. Check your inbox and spam folder.');
    } catch (err: any) {
      setError(err.message || 'Unable to send the password reset email.');
      setTurnstileToken('');
      setChallengeKey(key => key + 1);
    }
  };

  return (
    <div style={{ backgroundColor: '#F5F5F5', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: '#0056D2', boxShadow: '0 4px 8px rgba(0,0,0,0.15)' }}>
        <div style={{ maxWidth: '100%', margin: '0 auto', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="SpinTradeHub logo" style={{ width: '34px', height: '34px', borderRadius: '8px', objectFit: 'cover' }} />
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'white' }}>
              <span style={{ fontSize: '20px' }}>←</span>
              <h1 style={{ fontSize: '16px', fontWeight: 'bold', margin: 0, color: 'white' }}>Back</h1>
            </Link>
          </div>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 2px 12px rgba(0,0,0,0.1)' }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#0056D2', margin: 0 }}>SpinTradeHub</h1>
              <p style={{ fontSize: '12px', color: '#999', margin: '8px 0 0 0' }}>B2B Industrial Trading</p>
            </div>

            <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#333', marginBottom: '24px' }}>Login</h2>

            {error && (
              <div role="alert" style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: '#FFEBEE', borderRadius: '8px', color: '#991B1B', fontSize: '14px' }}>
                {error}
              </div>
            )}
            {notice && (
              <div role="status" style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: '#ECFDF5', borderRadius: '8px', color: '#166534', fontSize: '14px' }}>
                {notice}
              </div>
            )}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', color: '#333', fontWeight: '600', marginBottom: '8px', fontSize: '13px' }}>Email</label>
                <input
                  aria-label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ width: '100%', padding: '12px 16px', border: '1px solid #E0E0E0', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#0056D2')}
                  onBlur={(e) => (e.currentTarget.style.borderColor = '#E0E0E0')}
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#333', fontWeight: '600', marginBottom: '8px', fontSize: '13px' }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    aria-label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ width: '100%', padding: '12px 16px 12px 16px', border: '1px solid #E0E0E0', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#0056D2')}
                    onBlur={(e) => (e.currentTarget.style.borderColor = '#E0E0E0')}
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{ position: 'absolute', right: '4px', top: '50%', transform: 'translateY(-50%)', width: '44px', height: '44px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <button type="button" onClick={handlePasswordReset} style={{ minHeight: '44px', background: 'none', border: 'none', color: '#0056D2', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>Forgot password?</button>
              </div>

              <TurnstileWidget action="login" onToken={setTurnstileToken} resetKey={challengeKey} />
              <button
                type="submit"
                disabled={loading || !turnstileToken}
                style={{ width: '100%', minHeight: '48px', backgroundColor: '#FF8C00', color: '#111827', fontWeight: '700', padding: '12px 16px', borderRadius: '12px', border: 'none', cursor: 'pointer', fontSize: '15px', opacity: loading ? 0.6 : 1 }}
                onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#E67E00')}
                onMouseOut={(e) => (e.currentTarget.style.background = '#FF8C00')}
              >
                {loginAttempted && !error ? 'Redirecting...' : loading ? 'Logging in...' : 'Login'}
              </button>
            </form>

            <p style={{ textAlign: 'center', color: '#666', marginTop: '24px', fontSize: '13px' }}>
              Don't have an account?{' '}
              <Link href="/signup" style={{ color: '#0056D2', textDecoration: 'none', fontWeight: '600' }}>Sign up</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
