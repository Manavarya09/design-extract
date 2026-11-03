import { SITE_URL } from '../seo-config';
import { PLAN, PLANS, FREE_RUNS } from '../../lib/plan.js';
import PricingPlans from './PricingPlans';

export const metadata = {
  title: 'Pricing — designlang',
  description: `The designlang CLI is free. On designlang.app you get ${FREE_RUNS} free live runs, then Pro is ${PLAN.price} a month, Team ${PLANS.team.price} for ${PLANS.team.seats} seats and Agency ${PLANS.agency.price} for ${PLANS.agency.seats}. Enterprise on request.`,
  alternates: { canonical: `${SITE_URL}/pricing` },
};

const FAQ = [
  {
    q: 'What counts as a run?',
    a: 'Each extraction, motion read or studio session you start on designlang.app costs one credit. Downloading or sharing a result you already have doesn’t. Pro has 200 credits a month, which reset on the 1st (UTC) and don’t roll over. A run that fails to deliver a result gives its credit back.',
  },
  {
    q: 'How do seats and shared credits work?',
    a: `Team and Agency belong to a workspace, not a person. Everyone in it draws on one pool of credits (${PLANS.team.credits.toLocaleString()} a month on Team, ${PLANS.agency.credits.toLocaleString()} on Agency), and an open invite holds a seat until it is accepted or revoked. The owner can hand the workspace to someone else, and anyone can leave.`,
  },
  {
    q: 'What can each role do?',
    a: 'Viewers read projects, snapshots and comments. Editors also save snapshots, run sites, manage monitors, comment and set baselines. Admins also invite people, publish changelogs and manage Brand Context tokens. The owner also handles billing.',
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
    a: 'Any time: Pro from your account page, Team and Agency from the workspace page. You keep the plan until the end of the period you paid for, a month or a year.',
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
        need a plan. Work alone on Pro, or share a workspace on Team or Agency.
      </p>

      <PricingPlans />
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
