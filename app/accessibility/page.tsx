import Link from 'next/link';

export default function AccessibilityPage() {
  return (
    <main className="assessment-page">
      <Link href="/">← Back to SpinTradeHub</Link>
      <header>
        <p>Accessibility statement</p>
        <h1>WCAG 2.1 AA self-assessment</h1>
        <p>Last reviewed during the current website release. SpinTradeHub is committed to progressively improving accessibility for the public website and PWA.</p>
      </header>
      <section>
        <h2>Current conformance claim</h2>
        <p><strong>Self-assessed target:</strong> WCAG 2.1 Level AA.</p>
        <p>This is an internal self-assessment supported by automated and browser checks. It is not an independent certification or guarantee of full conformance.</p>
      </section>
      <section>
        <h2>Measures implemented</h2>
        <ul>
          <li>Keyboard focus indicators and skip-to-content navigation</li>
          <li>Minimum 44×44px controls and mobile safe-area support</li>
          <li>Associated form labels, autocomplete, validation and error states</li>
          <li>Responsive layouts tested from 320px through 1440px and at 200% zoom</li>
          <li>Reduced-motion support and non-color status indicators</li>
          <li>Descriptive links, buttons, images and accessible loading states</li>
          <li>Dark mode and RTL language support</li>
          <li>Keyboard search shortcut and accessible product comparison controls</li>
        </ul>
      </section>
      <section>
        <h2>Known limitations</h2>
        <p>Third-party machine translation, user-entered product content and some external links cannot be guaranteed to meet the same standard. Some dynamically generated seller content may contain missing or inaccurate text alternatives.</p>
      </section>
      <section>
        <h2>Report an accessibility issue</h2>
        <p>Email <a href="mailto:info@spintradehub.com?subject=Accessibility%20issue">info@spintradehub.com</a> with the page URL, browser/device and description of the barrier. We aim to review accessibility reports promptly.</p>
      </section>
      <section>
        <h2>Formal certification next step</h2>
        <p>Independent WCAG 2.1 AA certification requires an accredited accessibility specialist to perform manual assistive-technology testing, representative user journeys and an audit report. Automated checks cannot create that certification.</p>
      </section>
    </main>
  );
}
