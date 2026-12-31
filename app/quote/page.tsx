'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import TurnstileWidget from '@/components/TurnstileWidget';

const initialForm = {
  company: '',
  contactName: '',
  email: '',
  phone: '',
  item: '',
  category: 'Bearings',
  specifications: '',
  quantity: '1',
  unit: 'pieces',
  unitPrice: '',
  freight: '0',
  markup: '0',
  destination: '',
  validity: '7',
  delivery: '',
};

const money = (value: number) => new Intl.NumberFormat('en-AE', {
  style: 'currency',
  currency: 'AED',
  maximumFractionDigits: 2,
}).format(Number.isFinite(value) ? value : 0);

export default function QuickQuotePage() {
  const { user } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [challengeKey, setChallengeKey] = useState(0);

  const totals = useMemo(() => {
    const quantity = Math.max(0, Number(form.quantity) || 0);
    const base = quantity * Math.max(0, Number(form.unitPrice) || 0);
    const margin = base * Math.max(0, Number(form.markup) || 0) / 100;
    const freight = Math.max(0, Number(form.freight) || 0);
    return { base, margin, freight, total: base + margin + freight };
  }, [form.quantity, form.unitPrice, form.markup, form.freight]);

  const update = (key: keyof typeof form, value: string) => setForm(current => ({ ...current, [key]: value }));
  const complete = Boolean(form.company && form.contactName && form.email && form.item && form.destination && totals.total > 0);

  const quoteText = [
    'ROUGH QUOTATION REQUEST',
    'Indicative pricing only — final supplier quotation, taxes, stock and shipping require confirmation.',
    '',
    `Company: ${form.company}`,
    `Contact: ${form.contactName}`,
    `Email: ${form.email}`,
    `Phone: ${form.phone || 'Not provided'}`,
    '',
    `Item: ${form.item}`,
    `Category: ${form.category}`,
    `Specifications: ${form.specifications || 'Not provided'}`,
    `Quantity: ${form.quantity} ${form.unit}`,
    `Indicative unit price: ${money(Number(form.unitPrice))}`,
    `Goods subtotal: ${money(totals.base)}`,
    `Contingency/handling (${form.markup}%): ${money(totals.margin)}`,
    `Estimated freight: ${money(totals.freight)}`,
    `ROUGH TOTAL: ${money(totals.total)}`,
    `Destination: ${form.destination}`,
    `Requested delivery: ${form.delivery || 'To be confirmed'}`,
    `Validity: ${form.validity} days from issue`,
  ].join('\n');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!complete) return;
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: `[Rough Quote] ${form.item} — ${form.company}`,
          body: quoteText,
          replyTo: form.email,
          turnstileToken,
          turnstileAction: 'quick_quote',
        }),
      });
      if (!response.ok) throw new Error('Request failed');
      setStatus('sent');
    } catch {
      setStatus('error');
    } finally {
      setTurnstileToken('');
      setChallengeKey(key => key + 1);
    }
  };

  const download = () => {
    const blob = new Blob([quoteText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rough-quote-${form.item.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'spintradehub'}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="quickQuotePage">
      <header className="quickQuoteHeader">
        <Link href="/">← Back to marketplace</Link>
        <p>Rough quotation calculator</p>
        <h1>Prepare an indicative quotation request</h1>
        <span>Use your known or estimated unit rate. SpinTradeHub does not invent supplier pricing.</span>
      </header>

      <div className="quickQuoteLayout">
        <form onSubmit={submit} className="quickQuoteForm">
          <fieldset>
            <legend>Requester details</legend>
            <label htmlFor="quote-company">Company</label>
            <input id="quote-company" autoComplete="organization" required value={form.company} onChange={e => update('company', e.target.value)} />
            <label htmlFor="quote-name">Contact name</label>
            <input id="quote-name" autoComplete="name" required value={form.contactName} onChange={e => update('contactName', e.target.value)} />
            <label htmlFor="quote-email">Email</label>
            <input id="quote-email" type="email" autoComplete="email" required value={form.email} onChange={e => update('email', e.target.value)} />
            <label htmlFor="quote-phone">Phone <span>(optional)</span></label>
            <input id="quote-phone" type="tel" autoComplete="tel" value={form.phone} onChange={e => update('phone', e.target.value)} />
          </fieldset>

          <fieldset>
            <legend>Requirement</legend>
            <label htmlFor="quote-item">Product or service</label>
            <input id="quote-item" required value={form.item} onChange={e => update('item', e.target.value)} placeholder="e.g. KYK 6205 bearing" />
            <label htmlFor="quote-category">Category</label>
            <select id="quote-category" value={form.category} onChange={e => update('category', e.target.value)}>
              {['Bearings', 'V-Belts', 'Grease', 'Lubricants', 'Machinery', 'Accessories', 'Other'].map(category => <option key={category}>{category}</option>)}
            </select>
            <label htmlFor="quote-specifications">Specifications <span>(optional)</span></label>
            <textarea id="quote-specifications" value={form.specifications} onChange={e => update('specifications', e.target.value)} placeholder="Brand, model, material, condition, standards…" />
            <div className="quickQuoteInline">
              <div><label htmlFor="quote-quantity">Quantity</label><input id="quote-quantity" type="number" min="1" required value={form.quantity} onChange={e => update('quantity', e.target.value)} /></div>
              <div><label htmlFor="quote-unit">Unit</label><select id="quote-unit" value={form.unit} onChange={e => update('unit', e.target.value)}><option>pieces</option><option>sets</option><option>kg</option><option>litres</option><option>cartons</option><option>pallets</option></select></div>
            </div>
            <label htmlFor="quote-price">Indicative unit price (AED)</label>
            <input id="quote-price" type="number" min="0" step="0.01" inputMode="decimal" required value={form.unitPrice} onChange={e => update('unitPrice', e.target.value)} />
          </fieldset>

          <fieldset>
            <legend>Commercial assumptions</legend>
            <label htmlFor="quote-freight">Estimated freight (AED)</label>
            <input id="quote-freight" type="number" min="0" step="0.01" value={form.freight} onChange={e => update('freight', e.target.value)} />
            <label htmlFor="quote-markup">Handling / contingency (%)</label>
            <input id="quote-markup" type="number" min="0" max="100" step="0.1" value={form.markup} onChange={e => update('markup', e.target.value)} />
            <label htmlFor="quote-destination">Delivery destination</label>
            <input id="quote-destination" required value={form.destination} onChange={e => update('destination', e.target.value)} placeholder="City, country" />
            <label htmlFor="quote-delivery">Requested delivery <span>(optional)</span></label>
            <input id="quote-delivery" value={form.delivery} onChange={e => update('delivery', e.target.value)} placeholder="e.g. within 14 days" />
            <label htmlFor="quote-validity">Quotation validity</label>
            <select id="quote-validity" value={form.validity} onChange={e => update('validity', e.target.value)}><option value="3">3 days</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select>
          </fieldset>
        </form>

        <aside className="quickQuoteSummary" aria-labelledby="rough-total-title">
          <p>Indicative draft</p>
          <h2 id="rough-total-title">Rough quote</h2>
          <dl>
            <div><dt>Goods subtotal</dt><dd>{money(totals.base)}</dd></div>
            <div><dt>Handling / contingency</dt><dd>{money(totals.margin)}</dd></div>
            <div><dt>Estimated freight</dt><dd>{money(totals.freight)}</dd></div>
            <div className="quickQuoteTotal"><dt>Rough total</dt><dd>{money(totals.total)}</dd></div>
          </dl>
          <p className="quickQuoteNotice">This is an estimate for discussion only. It is not a supplier invoice, binding offer, stock guarantee or tax calculation.</p>
          {!user && <p className="quickQuoteNotice">You can prepare and submit this request without signing in.</p>}
          <TurnstileWidget action="quick_quote" onToken={setTurnstileToken} resetKey={challengeKey} />
          <button type="button" disabled={!complete || !turnstileToken || status === 'sending'} onClick={() => document.querySelector<HTMLFormElement>('.quickQuoteForm')?.requestSubmit()}>
            {status === 'sending' ? 'Sending request…' : 'Send rough quote request'}
          </button>
          <button type="button" disabled={!complete} onClick={() => window.print()}>Print quote</button>
          <button type="button" disabled={!complete} onClick={download}>Download text copy</button>
          <details className="quickQuotePreview">
            <summary>Preview request text</summary>
            <pre>{quoteText}</pre>
          </details>
          {status === 'sent' && <p role="status">Your quotation request was sent. The SpinTradeHub team can follow up with supplier confirmation.</p>}
          {status === 'error' && <p role="alert">The request could not be sent. Download the quote or contact info@spintradehub.com.</p>}
          {status !== 'sending' && !complete && <small>Complete the required fields and enter an indicative unit price to enable actions.</small>}
        </aside>
      </div>
    </main>
  );
}
