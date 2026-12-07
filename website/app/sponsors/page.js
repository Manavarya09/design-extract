// /sponsors: what a sponsor gets and what it costs, so a company can decide
// without an email thread. The audience figures are dated because they are
// typed in, not live; update AS_OF with them.

import { pageMeta } from '../../lib/seo/meta.js';
import { SPONSORS } from '../components/SponsorFlow';
import '../packs/packs.css';
import './sponsors.css';

const CONTACT = 'manav@designlang.app';
const AS_OF = '6 December 2026';
const AUDIENCE = [
  ['5,276', 'GitHub stars'],
  ['9,799', 'npm downloads in the last 30 days'],
  ['437', 'forks'],
];

const TIERS = [
  { name: 'Supporter', price: '$49', gets: ['Your name and link in the README sponsors list', 'Your name and link on this page'] },
  { name: 'Partner', price: '$99', gets: ['Your logo and one line in the sponsors band on the designlang.app home page', 'Your logo and link in the README', 'Everything in Supporter'] },
  { name: 'Lead', price: '$199', limit: 'Two places', gets: ['A banner at the top of the README Sponsors section', 'First place in the home page sponsors band', '“Sponsored by” credit in the footer of every page', 'Everything in Partner'] },
];

export const metadata = pageMeta({
  title: 'Sponsor designlang',
  description: `Put your developer tool in front of designlang’s users: the README of a ${AUDIENCE[0][0]}-star repository and the designlang.app home page. From ${TIERS[0].price} a month.`,
  path: '/sponsors',
});

const mail = (tier) => `mailto:${CONTACT}?subject=${encodeURIComponent(`Sponsoring designlang: ${tier}`)}`;

export default function SponsorsPage() {
  return (
    <main className="pk-page">
      <section>
        <h1 className="acct-title">Sponsor <strong>designlang</strong></h1>
        <p className="acct-lede">
          designlang is a free, open-source tool that developers run to read a site’s design system. Sponsors keep it free,
          and get seen by the people who use it: in the GitHub README and on the home page.
        </p>
        <dl className="sp-aud">
          {AUDIENCE.map(([n, label]) => <div key={label}><dt>{n}</dt><dd>{label}</dd></div>)}
        </dl>
        <p className="pk-fine">Figures as of {AS_OF}, from GitHub and the npm registry.</p>
      </section>

      <section aria-labelledby="sp-tiers">
        <h2 id="sp-tiers" className="pk-h">Three ways to sponsor</h2>
        <div className="sp-tiers">
          {TIERS.map((t) => (
            <div key={t.name} className="sp-tier">
              <h3>{t.name}</h3>
              <p className="sp-price">{t.price}<span> a month</span></p>
              {t.limit ? <p className="sp-limit">{t.limit}</p> : null}
              <ul>{t.gets.map((g) => <li key={g}>{g}</li>)}</ul>
              <a className="sp-go" href={mail(t.name)}>Ask about {t.name}</a>
            </div>
          ))}
        </div>
        <p className="pk-fine">
          Billed monthly, cancel any time; your placement stays until the end of the month you paid for. Links are marked as
          sponsored, as search engines require for paid placements. We take developer tools and services we would be comfortable
          recommending, and may decline others.
        </p>
      </section>

      <section className="pk-cols" aria-labelledby="sp-now">
        <div>
          <h2 id="sp-now" className="pk-h">Current sponsors</h2>
          <p className="pk-p">Thank you. These companies pay for the time that goes into the CLI.</p>
        </div>
        <ul className="sp-now">
          {SPONSORS.map((s) => (
            <li key={s.name}>
              <a href={s.href} target="_blank" rel="sponsored noopener">
                <img src={s.logo} alt="" width="28" height="28" loading="lazy" decoding="async" data-keep-radius />
                <b>{s.name}</b>
              </a>
              <span>{s.line}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="pk-terms" aria-labelledby="sp-talk">
        <div>
          <h2 id="sp-talk" className="pk-h">Something else in mind?</h2>
          <ul>
            <li>A one-off placement, a docs example for your product, or a different budget: write and say what you need.</li>
            <li>You get a reply from the maintainer, usually within two working days.</li>
          </ul>
        </div>
        <div className="pk-order"><a className="pk-buy" href={mail('a question')}>Email {CONTACT}</a></div>
      </section>
    </main>
  );
}
