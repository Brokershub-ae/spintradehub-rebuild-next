import Link from 'next/link';

const rows = [
  ['Visual design', '9/10', 'Consistent hierarchy, spacing, colors and surfaces across key pages'],
  ['Usability', '9/10', 'Clear search, navigation, URL state, feedback, recovery and accessible labels'],
  ['Interaction design', '9/10', 'Signifiers, feedback, constraints and predictable action states'],
  ['Typography', '9/10', 'Readable scale, fallbacks, 200% zoom and balanced headings'],
  ['Microinteractions', '9/10', 'Loading skeletons, pressed/focus states, keyboard shortcut and honest feedback'],
  ['Lean UX', '8/10', 'Incremental releases and automated checks; real research cadence remains external'],
  ['Ethical engagement', '8/10', 'Saved history/search investment without coercive notifications or streaks'],
  ['Website/PWA platform adaptation', '8/10', 'Safe areas, 44px controls, dark mode and installable PWA'],
  ['Overall product simplicity', '9/10', 'Reduced decorative panels and prioritized marketplace value'],
];

export default function AssessmentPage() {
  return (
    <main className="assessment-page">
      <Link href="/">← Back to SpinTradeHub</Link>
      <header>
        <p>Internal evidence summary · Updated 31 December 2026</p>
        <h1>UI/UX assessment</h1>
        <p>This page reports implemented evidence only. It does not claim formal WCAG certification, native iOS certification or completed real-user research.</p>
      </header>
      <section aria-labelledby="assessment-score-title">
        <h2 id="assessment-score-title">Current scores</h2>
        <div className="assessment-table-wrap">
          <table><thead><tr><th>Area</th><th>Score</th><th>Evidence</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row[0]}><th>{row[0]}</th><td>{row[1]}</td><td>{row[2]}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="assessment-external">
        <h2>External validation still required</h2>
        <ul>
          <li>Facilitated testing with representative buyers and suppliers</li>
          <li>NVDA/VoiceOver task completion by an accessibility specialist</li>
          <li>Physical-device Dynamic Type, haptic and safe-area inspection</li>
          <li>Formal WCAG 2.1 AA conformance review</li>
          <li>Team-owned Lean UX hypothesis and outcome-measurement cadence</li>
        </ul>
      </section>
      <Link href="/chatbot">Ask SpinBot about current capabilities →</Link>
    </main>
  );
}
