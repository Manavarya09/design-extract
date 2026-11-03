import { SITE_URL } from '../seo-config';
import { PLAN } from '../../lib/plan.js';
import PricingActions from './PricingActions';

export const metadata = {
  title: 'Pricing — designlang',
  description: `The designlang CLI is free. On designlang.app your first live run is free, then ${PLAN.name} is ${PLAN.price} a ${PLAN.period} for unlimited extraction, motion and studio runs.`,
  alternates: { canonical: `${SITE_URL}/pricing` },
};

export default function PricingPage() {
  return (
    <main className="acct-page">
      <h1 className="acct-title">Pricing</h1>
      <p className="acct-lede">
        The CLI is free and always will be. The website runs a real browser for you, so after your first free run it needs a plan.
      </p>
      <div className="price-grid">
        <section className="price-card">
          <h2>CLI</h2>
          <p className="price-amount">Free</p>
          <ul>
            <li>Every feature, on your own machine</li>
            <li>MCP server for Claude Code, Cursor and Windsurf</li>
            <li>No account needed</li>
          </ul>
          <code className="price-cmd">npx designlang stripe.com</code>
        </section>
        <section className="price-card price-card-pro">
          <h2>{PLAN.name}</h2>
          <p className="price-amount">{PLAN.price}<span>/{PLAN.period}</span></p>
          <ul>
            {PLAN.perks.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <PricingActions />
        </section>
      </div>
      <p className="acct-note">Your first run on the website is free once you sign in. Payments are handled by Dodo Payments.</p>
    </main>
  );
}
