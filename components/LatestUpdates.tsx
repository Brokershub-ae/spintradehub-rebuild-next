import Link from 'next/link';

const updates = [
  { icon: '🧭', title: 'Guided product finder', text: 'Build precise category, specification and country searches with reusable shortcuts.' },
  { icon: '⇄', title: 'Product comparison', text: 'Compare up to four products by brand, model, category, price and location.' },
  { icon: '📱', title: 'PWA-ready experience', text: 'Install SpinTradeHub and use the offline shell with dedicated app icons.' },
  { icon: '👁️', title: 'Guest browsing history', text: 'Recently viewed products are available without requiring an account.' },
  { icon: '🌙', title: 'Display preferences', text: 'Dark mode, RTL layout direction and AED/USD indicative display.' },
  { icon: '🤖', title: 'Smarter SpinBot', text: 'AI support now knows the current website capabilities and limitations.' },
];

export default function LatestUpdates() {
  return (
    <section className="latest-updates" aria-labelledby="latest-updates-title">
      <div className="latest-updates-heading">
        <div>
          <p>Platform release</p>
          <h2 id="latest-updates-title">What’s new on SpinTradeHub</h2>
          <span>Updated December 30, 2026</span>
        </div>
        <Link href="/chatbot">Ask SpinBot what’s new →</Link>
      </div>
      <div className="latest-update-grid">
        {updates.map(update => (
          <article key={update.title}>
            <span aria-hidden="true">{update.icon}</span>
            <h3>{update.title}</h3>
            <p>{update.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
