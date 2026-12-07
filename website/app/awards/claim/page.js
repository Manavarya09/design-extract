import JsonLd from '../../components/marketing/JsonLd';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';
import { pageMeta } from '../../../lib/seo/meta.js';
import { awardsView } from '../../../lib/awards/view.js';
import { AwardsNav } from '../parts.js';
import ClaimFlow from './ClaimFlow';
import '../../marketing.css';
import '../awards.css';

export const metadata = pageMeta({
  title: 'Claim your site on the designlang awards',
  description: 'Prove you own your domain with a meta tag or a DNS record. Get a badge with your live rank and a certificate, ask for a new reading, or hide or remove your page.',
  path: '/awards/claim',
});

export default function ClaimPage() {
  const known = awardsView().sites.map((s) => s.host);
  return (
    <main className="aw">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Awards', '/awards'], ['Claim your site', '/awards/claim']])] }} />
      <section className="aw-top">
        <div className="wrap">
          <AwardsNav current="/awards/claim" />
          <h1 className="h1">Claim your <strong>site</strong></h1>
          <p className="lede" style={{ maxWidth: '62ch', marginBottom: 32 }}>Four steps, a few minutes. Claiming is free. It never changes a score, and there is nothing here to buy: no place on the board can be paid for.</p>
          <ClaimFlow known={known} />
          <p className="aw-note">Do not want an account? You can ask for a page to be removed on the <a href="/takedown">takedown page</a>. How scores and claims work is on the <a href="/awards/method#claims">method page</a>.</p>
        </div>
      </section>
    </main>
  );
}
