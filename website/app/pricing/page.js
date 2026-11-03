import { SITE_URL } from '../seo-config';
import { PLAN, FREE_RUNS } from '../../lib/plan.js';
import PricingActions from './PricingActions';

export const metadata = {
  title: 'Pricing — designlang',
  description: `The designlang CLI is free. On designlang.app you get ${FREE_RUNS} free live runs, then ${PLAN.name} is ${PLAN.price} a ${PLAN.period} (or ${PLAN.yearlyPrice} a year) with ${PLAN.credits} credits a month.`,
  alternates: { canonical: `${SITE_URL}/pricing` },
};

const FAQ = [
  {
    q: 'What counts as a run?',
    a: 'Each extraction, motion read or studio session you start on designlang.app costs one credit. Downloading or sharing a result you already have doesn’t. Pro has 200 credits a month, which reset on the 1st (UTC) and don’t roll over. A run that fails to deliver a result gives its credit back.',
  },
  {
    q: 'Is the CLI still free?',
    a: (
      <>
        Yes, and it will stay free and open source under the MIT licence. <code>npx designlang &lt;site&gt;</code> runs
        every feature on your own machine, with no account.
      </>
    ),
  },
  {
    q: 'Can I cancel?',
    a: 'Any time, from your account page. You keep Pro until the end of the period you paid for, a month or a year.',
  },
  {
    q: 'Who handles payment?',
    a: 'Dodo Payments, our merchant of record. They take the payment, handle sales tax and GST, and send the receipt. designlang never sees your card details.',
  },
];

export default function PricingPage() {
  return (
    <main className="acct-page">
      <h1 className="acct-title">Simple <strong>pricing</strong></h1>
      <p className="acct-lede">
        The CLI is free. On this site, designlang runs a real browser for you, so after your {FREE_RUNS} free runs you
        need {PLAN.name}.
      </p>

      <div className="price-grid">
        <section className="price-card">
          <div className="price-card-head">
            <h2>CLI</h2>
            <span className="price-tag">Open source</span>
          </div>
          <p className="price-amount">Free</p>
          <p className="price-blurb">Every feature, on your own machine.</p>
          <ul>
            <li>Tokens, Tailwind, Figma, iOS, Android and Flutter output</li>
            <li>MCP server for Claude Code, Cursor and Windsurf</li>
            <li>No account, no limits</li>
          </ul>
          <code className="price-cmd">npx designlang stripe.com</code>
        </section>

        <section className="price-card price-card-pro">
          <div className="price-card-head">
            <h2>{PLAN.name}</h2>
            <span className="price-tag">On designlang.app</span>
          </div>
          <p className="price-amount">{PLAN.price}<span>per {PLAN.period}, or {PLAN.yearlyPrice} a year</span></p>
          <p className="price-blurb">Run it in the browser, with nothing to install.</p>
          <ul>
            {PLAN.perks.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <PricingActions />
        </section>
      </div>
      <p className="acct-note">You get {FREE_RUNS} free runs on the website once you sign in.</p>

      <section className="price-faq" aria-labelledby="pricing-faq">
        <h2 id="pricing-faq">Before you <strong>pay</strong></h2>
        <dl>
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
