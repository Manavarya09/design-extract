import { SITE_URL } from '../seo-config';
import Art from '../components/Art';

export const metadata = {
  title: 'Removal requests — designlang',
  description: 'How to remove your site from the Design Index and from Slop Score share pages, and how to correct a measurement.',
  alternates: { canonical: `${SITE_URL}/takedown` },
};

const EMAIL = 'takedown@designlang.app';

export default function TakedownPage() {
  return (
    <main className="acct-page legal">
      <Art name="index" className="is-hero" sizes="(max-width: 900px) 100vw, 760px" priority />
      <h1 className="acct-title">Removal requests</h1>
      <p className="acct-lede">Your site, your call. Ask and it comes out.</p>

      <h2>What we publish about a site</h2>
      <p>The Design Index holds measurements only: colour values, font family names, type sizes, spacing, corner radii, a count of shadows and a Slop Score band. No logos, screenshots, font files or copy. Slop Score share pages show one score and the measured values behind it. Share pages are never indexed by search engines.</p>

      <h2>How we read sites</h2>
      <p>The index honours robots.txt (for the designlang agent and for all agents), ai.txt and TDMRep reservations. A site that disallows us, or adds a disallow later, leaves the index on the next build.</p>

      <h2>To remove your site</h2>
      <p>Write to <span className="legal-mail">{EMAIL}</span> from an address at the domain, or tell us how you control it. We add it to the opt-out list; it leaves the index, the sitemap, the compare tool and any Slop Score share pages on the next build, usually within two working days.</p>
      <p><a className="btn-pill" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Remove my site from designlang')}`}>Email a removal request</a></p>

      <h2>To correct a measurement</h2>
      <p>If a number is wrong, tell us what it should be and where it comes from. Wrong numbers are bugs; we fix the reader and publish the fix in <a href="/bench">DesignBench</a>.</p>
    </main>
  );
}
