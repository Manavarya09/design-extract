'use client';

// The live preview on /packs: one set of website sections, redrawn from the
// values designlang read off each site. The tabs swap a set of CSS variables
// on the frame; the markup never changes, which is the point.

import { useState } from 'react';

const FONT = { inter: 'var(--font-pk-inter), system-ui, sans-serif', plex: 'var(--font-pk-plex), system-ui, sans-serif', system: 'system-ui, -apple-system, "Segoe UI", sans-serif' };

function vars(t) {
  const c = t.colours;
  return {
    '--d-page': c.page, '--d-panel': c.panel, '--d-line': c.line, '--d-text': c.text, '--d-muted': c.muted,
    '--d-accent': c.accent, '--d-on-accent': c.onAccent, '--d-font': FONT[t.font] || FONT.system,
    '--d-h-size': `${Math.min(t.heading.px, 60)}px`, '--d-h-weight': t.heading.weight, '--d-h-track': `${t.heading.tracking}em`,
    '--d-body': `${Math.min(t.bodyPx, 17)}px`, '--d-r-btn': `${t.radii.button}px`, '--d-r-card': `${t.radii.card}px`,
  };
}

const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null);

function Readout({ t }) {
  const rows = [
    ['Heading', `${t.heading.px}px, weight ${t.heading.weight}, spacing ${t.heading.spacing}`],
    ['Font', t.siteFont ? `${t.fontNote}` : t.fontNote],
    ['Accent', t.colours.accent, t.colours.accent],
    ['Page and text', `${t.colours.page} and ${t.colours.text}`, t.colours.page],
    ['Corners', `buttons ${t.radii.button}px, cards ${t.radii.card}px`],
    ['Contrast', `text ${t.contrast.text}:1, button ${t.contrast.button}:1`],
  ];
  return (
    <dl className="pk-read" aria-label={t.host ? `Values read from ${t.host}` : 'Stock values'}>
      {rows.map(([k, v, sw]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{sw ? <span className="pk-sw" style={{ background: sw }} aria-hidden /> : null}{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Sections() {
  return (
    <div className="pk-site">
      <div className="pk-s-nav">
        <b>Harbor</b>
        <span className="pk-s-links"><span>Product</span><span>Customers</span><span>Pricing</span></span>
        <span className="pk-s-btn is-small">Start free</span>
      </div>

      <div className="pk-s-hero">
        <span className="pk-s-tag">New: shared calendars</span>
        <h3>Bookings your front desk never has to chase</h3>
        <p>Harbor lets patients pick a time, reminds them the day before, and fills cancelled slots from your waiting list.</p>
        <div className="pk-s-row"><span className="pk-s-btn">Start free</span><span className="pk-s-btn is-quiet">See a clinic use it</span></div>
      </div>

      <div className="pk-s-grid">
        {[['Online booking', 'Patients choose from the times you open, on any device.'], ['Reminders', 'A text the day before. No-shows drop without a phone call.'], ['Waiting list', 'A cancelled slot is offered to the next person in line.']].map(([h, p]) => (
          <div key={h} className="pk-s-card"><span className="pk-s-dot" aria-hidden /><h4>{h}</h4><p>{p}</p></div>
        ))}
      </div>

      <div className="pk-s-split">
        <div className="pk-s-card pk-s-quote">
          <p>“We stopped calling people to confirm. The reminders did it for us in the first week.”</p>
          <span>Priya Raman, practice manager</span>
        </div>
        <div className="pk-s-card pk-s-price">
          <h4>Clinic</h4>
          <p className="pk-s-amount">$49<span> a month</span></p>
          <ul><li>Unlimited bookings</li><li>Text reminders</li><li>Waiting list</li></ul>
          <span className="pk-s-btn is-wide">Choose Clinic</span>
        </div>
      </div>

      <div className="pk-s-foot"><span>Harbor Scheduling</span><span>Privacy</span><span>Terms</span><span>Contact</span></div>
    </div>
  );
}

export default function PackDemo({ themes }) {
  const [key, setKey] = useState(themes[0].key);
  const t = themes.find((x) => x.key === key) || themes[0];
  return (
    <div className="pk-demo">
      <div className="pk-tabs" role="tablist" aria-label="Brand to fit the pack to">
        {themes.map((x) => (
          <button key={x.key} type="button" role="tab" aria-selected={x.key === key} className={x.key === key ? 'is-on' : ''} onClick={() => setKey(x.key)}>
            {x.host ? <><span className="pk-tab-sw" style={{ background: x.colours.accent }} aria-hidden />{x.host}</> : 'Not fitted'}
          </button>
        ))}
      </div>
      <div className="pk-stage">
        {/* The site squares every corner; the preview keeps the brand's own. */}
        <div className="pk-frame" data-keep-radius style={vars(t)} role="tabpanel" aria-label={t.host ? `The pack fitted to ${t.host}` : 'The pack with nothing fitted'}>
          <div className="pk-bar" aria-hidden><i /><i /><i /><span>harbor.example</span></div>
          <Sections />
        </div>
        <aside className="pk-side">
          <h3>{t.host ? `Read from ${t.host}` : 'Stock shadcn/ui theme'}</h3>
          <p>{t.host ? `designlang read these values on ${day(t.readAt)}. The sections are the same code in every tab; only these values change.` : 'The same sections with no brand applied: how a shadcn/ui component looks before anyone themes it.'}</p>
          <Readout t={t} />
        </aside>
      </div>
    </div>
  );
}
