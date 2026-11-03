import LogDirectory from './LogDirectory';
import './log.css';

export const metadata = {
  title: 'Public design changelogs — designlang',
  description:
    'Verified, public histories of design changes on live websites: palette, type and spacing, before and after, with an RSS feed for each.',
  alternates: { canonical: 'https://designlang.app/log' },
};

export default function LogIndexPage() {
  return (
    <main className="cl-page">
      <header className="cl-hero" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <p className="cl-eyebrow">Design changelogs</p>
          <h1 className="cl-title">How live sites change their design</h1>
          <p className="cl-host">
            Confirmed changes only, watched by designlang and published by the site owners. Colors, type and spacing,
            before and after.
          </p>
          <div className="cl-actions">
            <a className="cl-btn" href="/log/manage">Publish yours</a>
          </div>
        </div>
      </header>
      <LogDirectory />
    </main>
  );
}
