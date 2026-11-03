import { SITE_URL } from '../seo-config';

export const metadata = {
  title: 'The designlang bot — designlang',
  description: 'How designlang identifies itself when it visits a site, what it reads, and how to opt out.',
  alternates: { canonical: `${SITE_URL}/bot` },
};

export default function BotPage() {
  return (
    <main className="acct-page legal">
      <h1 className="acct-title">The <strong>designlang bot</strong></h1>
      <p className="acct-lede">
        designlang reads a page&rsquo;s computed styles: colours, type, spacing, shadows and motion. People ask it to
        visit sites, either once from designlang.app or on a schedule through a monitor.
      </p>

      <h2 className="acct-subtitle">How to recognise it</h2>
      <p className="acct-note">
        Requests carry the user agent <code>designlang/&lt;version&gt; (+https://designlang.app/bot)</code>. It loads a
        page in a real browser, the way a visitor would. A monitor visits a page at most once a day, plus up to two
        more visits ten minutes apart when it sees a change and wants to confirm it. It does not submit forms or sign in.
      </p>

      <h2 className="acct-subtitle">Opting out</h2>
      <p className="acct-note">
        Scheduled monitors read your <code>robots.txt</code> and stop if it disallows the <code>designlang</code>{' '}
        agent. To block them, add:
      </p>
      <pre className="acct-note" style={{ background: 'var(--surface)', padding: 16, borderRadius: 12, overflowX: 'auto' }}>
{`User-agent: designlang
Disallow: /`}
      </pre>
      <p className="acct-note">
        A visit someone starts by hand from the website works like the command-line tool and does not read{' '}
        <code>robots.txt</code>, the same as opening the page in a browser. If you want it to stop, or have a
        question, write to the address on the <a href="/terms">terms page</a>.
      </p>
    </main>
  );
}
