'use client';

import { useState } from 'react';

export default function OfferSubscription() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: '[Offer subscription] New website subscriber',
          body: `Please subscribe this address to SpinTradeHub offer updates: ${email}`,
          replyTo: email,
        }),
      });
      if (!response.ok) throw new Error('Subscription request failed');
      setStatus('sent');
      setEmail('');
    } catch {
      setStatus('error');
    }
  };
  return (
    <section className="offer-subscription" aria-labelledby="offer-subscription-title">
      <div>
        <h2 id="offer-subscription-title">Get relevant industrial offers</h2>
        <p>Subscribe to new promotions, marketplace updates and featured supplier catalogues.</p>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="offer-email">Email address</label>
        <div>
          <input id="offer-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@company.com" />
          <button type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Subscribe'}</button>
        </div>
        {status === 'sent' && <p role="status">Subscription request received.</p>}
        {status === 'error' && <p role="alert">Unable to subscribe. Please try again or email info@spintradehub.com.</p>}
      </form>
    </section>
  );
}
