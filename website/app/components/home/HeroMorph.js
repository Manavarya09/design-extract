// The homepage's one orchestrated moment: a default, AI-built billing card is
// re-themed to linear.app's design while you watch. A scan line sweeps across,
// the card underneath turns into the on-brand version, the token diff ticks
// over row by row, and the brand-match score climbs to its final value. Then
// the pull request it became appears. Drawn final when motion is off.
//
// Linear's values (#5e6ad2, #08090a, Inter Variable) are from the real read
// in public/gallery/linear-app and the 3 November 2026 bench.

const TOKENS = [
  ['--primary', '#3b82f6', '#5e6ad2'],
  ['--background', '#ffffff', '#08090a'],
  ['--radius', '0.5rem', '0.375rem'],
  ['--font-sans', 'ui-sans-serif', 'Inter Variable'],
];

function Card({ variant }) {
  return (
    <div className={`hm-ui hm-ui-${variant}`}>
      <div className="hm-ui-top">
        <span className="hm-ui-logo" />
        <span className="hm-ui-crumb">Team</span>
        <span className="hm-ui-avatar" />
      </div>
      <p className="hm-ui-h">Invite your team</p>
      <p className="hm-ui-p">Bring in the people you build with, and choose what each of them can change.</p>
      <div className="hm-ui-plans">
        <div className="hm-ui-plan"><b>Viewer</b><span>Can comment</span></div>
        <div className="hm-ui-plan is-on"><b>Editor</b><span>Can change projects</span></div>
      </div>
      <ul className="hm-ui-list">
        <li>Opens every project</li>
        <li>Edits tokens and components</li>
        <li>Cannot remove other people</li>
      </ul>
      <div className="hm-ui-actions">
        <span className="hm-ui-btn">Send invites</span>
        <span className="hm-ui-ghost">Copy link</span>
      </div>
    </div>
  );
}

export default function HeroMorph() {
  return (
    <div
      className="hm"
      data-play
      role="img"
      aria-label="Example: a generic AI-built team invite card, with a blue button on white, is re-themed to linear.app's design: near-black background, indigo #5e6ad2 button, Inter Variable and a 6px radius. Four token changes are listed and the brand-match score rises from 38 to 94. The result is opened as pull request #142."
    >
      <div className="hm-stage" aria-hidden="true">
        <div className="hm-frame">
          <Card variant="before" />
          <div className="hm-after pa"><Card variant="after" /></div>
          <span className="hm-scan pa" />
        </div>

        <div className="hm-side">
          <div className="hm-score">
            <span className="hm-score-label">Brand match with linear.app</span>
            <span className="hm-score-num"><span className="hm-count pa" /></span>
            <span className="hm-score-bar"><i className="pa" /></span>
          </div>
          <ul className="hm-diff">
            {TOKENS.map(([name, from, to], i) => (
              <li key={name} style={{ '--i': i }}>
                <code className="hm-diff-name">{name}</code>
                <span className="hm-diff-vals">
                  <s className="hm-from pa">{from}</s>
                  <b className="hm-to pa">{to}</b>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="hm-pr pa">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="4" cy="3.5" r="1.8" /><circle cx="4" cy="12.5" r="1.8" /><circle cx="12" cy="12.5" r="1.8" /><path d="M4 5.3v5.4M12 10.7V7a3 3 0 0 0-3-3H7" /><path d="m8.5 2.3-1.7 1.7 1.7 1.7" /></svg>
          <span><b>Re-theme to linear.app</b> opened as #142</span>
        </div>
      </div>
    </div>
  );
}
