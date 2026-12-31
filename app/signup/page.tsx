'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@/lib/firebase-service';
import Link from 'next/link';
import TurnstileWidget from '@/components/TurnstileWidget';

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [challengeKey, setChallengeKey] = useState(0);
  const router = useRouter();

  const countries = [
    'United Arab Emirates', 'India', 'USA', 'United Kingdom', 'Saudi Arabia',
    'Qatar', 'Oman', 'Kuwait', 'Germany', 'Singapore', 'Australia',
    'Canada', 'China', 'France', 'Japan', 'South Africa', 'Nigeria',
  ].sort();

  const roles = ['supplier', 'buyer'];

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!fullName || !username || !email || !phone || !country || !role || !password) {
        throw new Error('Please fill in all fields');
      }
      if (!turnstileToken) throw new Error('Complete the security verification');
      const verification = await fetch('/api/turnstile/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: turnstileToken, action: 'signup' }),
      });
      if (!verification.ok) throw new Error('Security verification expired. Please try again.');

      await authService.signup(email, password, {
        name: fullName,
        username,
        email,
        phone,
        region: country,
        role: role as 'supplier' | 'buyer',
      });

      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
      setTurnstileToken('');
      setChallengeKey(key => key + 1);
    }
  };

  const inputStyle = { width: '100%', minHeight: '48px', padding: '12px 16px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '16px', boxSizing: 'border-box' as const, outline: 'none' };
  const labelStyle = { display: 'block', color: '#334155', fontWeight: '600', marginBottom: '6px', fontSize: '14px' };
  
  return (
    <div style={{ backgroundColor: '#F5F5F5', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: '#0056D2', boxShadow: '0 4px 8px rgba(0,0,0,0.15)' }}>
        <div style={{ maxWidth: '100%', margin: '0 auto', padding: '16px' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'white' }}>
            <span style={{ fontSize: '20px' }}>←</span>
            <h1 style={{ fontSize: '16px', fontWeight: 'bold', margin: 0, color: 'white' }}>Back</h1>
          </Link>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ width: '100%', maxWidth: '450px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 2px 12px rgba(0,0,0,0.1)' }}>
            <div style={{ textAlign: 'center', marginBottom: '28px' }}>
              <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#0056D2', margin: 0 }}>Create Account</h1>
              <p style={{ fontSize: '12px', color: '#999', margin: '8px 0 0 0' }}>Join SpinTradeHub Today</p>
            </div>

            {error && <div role="alert" style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: '#FFEBEE', borderRadius: '8px', color: '#991B1B', fontSize: '14px' }}>{error}</div>}

            <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label htmlFor="signup-full-name" style={labelStyle}>Full name</label>
                <input id="signup-full-name" type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} style={inputStyle} required disabled={loading} />
              </div>

              <div>
                <label htmlFor="signup-username" style={labelStyle}>Username</label>
                <input id="signup-username" type="text" autoComplete="username" minLength={3} value={username} onChange={(e) => setUsername(e.target.value)} style={inputStyle} required disabled={loading} />
              </div>

              <div>
                <label htmlFor="signup-email" style={labelStyle}>Email address</label>
                <input id="signup-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} required disabled={loading} />
              </div>

              <div>
                <label htmlFor="signup-phone" style={labelStyle}>Phone number</label>
                <input id="signup-phone" type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} required disabled={loading} />
              </div>

              <div>
                <label htmlFor="signup-country" style={labelStyle}>Country / region</label>
                <select id="signup-country" autoComplete="country-name" value={country} onChange={(e) => setCountry(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }} required disabled={loading}>
                  <option value="">Select a country</option>
                  {countries.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="signup-role" style={labelStyle}>Account role</label>
                <select id="signup-role" value={role} onChange={(e) => setRole(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }} required disabled={loading}>
                  <option value="">Select a role</option>
                  <option value="supplier">Supplier</option>
                  <option value="buyer">Buyer</option>
                </select>
              </div>

              <div>
                <label htmlFor="signup-password" style={labelStyle}>Password <span style={{ color: '#64748b', fontWeight: 400 }}>(minimum 8 characters)</span></label>
                <div style={{ position: 'relative' }}>
                  <input id="signup-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} style={{ ...inputStyle, paddingRight: 52 }} required disabled={loading} />
                  <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 2, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>{showPassword ? '🙈' : '👁️'}</button>
                </div>
              </div>

              <TurnstileWidget action="signup" onToken={setTurnstileToken} resetKey={challengeKey} />
              <button type="submit" disabled={loading || !turnstileToken} style={{ width: '100%', minHeight: 48, backgroundColor: '#FF8C00', color: '#111827', fontWeight: 'bold', padding: '12px 16px', borderRadius: '12px', border: 'none', cursor: 'pointer', fontSize: '16px', marginTop: '8px', opacity: loading || !turnstileToken ? 0.6 : 1 }}>
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <p style={{ textAlign: 'center', color: '#666', marginTop: '20px', fontSize: '12px' }}>
              Already have an account?{' '}
              <Link href="/login" style={{ color: '#0056D2', textDecoration: 'none', fontWeight: '600' }}>Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
