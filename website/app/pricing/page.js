import { SITE_URL } from '../seo-config';
import { PLAN, PLANS, FREE_RUNS, JOB_LIMITS, CREDITS_EXPLAINED } from '../../lib/plan.js';
import PricingPlans from './PricingPlans';

export const metadata = {
  title: 'Pricing — designlang',
  description: `Re-theme your app to any site's design, keep your AI on-brand, and watch competitors. Pro is ${PLAN.price} a month with ${JOB_LIMITS.pro.rethemes} re-themes, ${JOB_LIMITS.pro.prChecks} pull request checks and ${JOB_LIMITS.pro.competitors} competitors. Team ${PLANS.team.price}, Agency ${PLANS.agency.price}. The CLI is free.`,
  alternates: { canonical: `${SITE_URL}/pricing` },
};

const FAQ = [
  {
    q: 'What happens when I reach a monthly limit?',
    a: `Nothing breaks. Open pull requests stay open, your editor keeps its brand rules, and competitors are still watched. New re-themes or pull request checks wait until the 1st (UTC), or until you move up a plan. Pro has ${JOB_LIMITS.pro.rethemes} re-themes and ${JOB_LIMITS.pro.prChecks} checks a month, Team ${JOB_LIMITS.team.rethemes} and ${JOB_LIMITS.team.prChecks.toLocaleString('en-US')}, Agency ${JOB_LIMITS.agency.rethemes} and ${JOB_LIMITS.agency.prChecks.toLocaleString('en-US')}.`,
  },
  {
    q: 'Does a re-theme merge anything for me?',
    a: 'No. A re-theme opens a pull request on a repository you connect, and a Brand Guard fix is a commit you choose to add. You review and merge both yourself.',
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
      <h1 className="acct-title">Pay for the jobs, not the features</h1>
      <p className="acct-lede">
        Every paid plan does the same three things: re-themes your app to a site’s design, keeps your AI on-brand, and
        watches your competitors. The plans differ in how much of each you get and how many people share it. The CLI
        stays free.
      </p>

      <PricingPlans />
      <section className="price-credits" aria-labelledby="price-credits-h">
        <h2 id="price-credits-h">How credits work</h2>
        <p>{CREDITS_EXPLAINED} Signing in gives you {FREE_RUNS} free runs.</p>
      </section>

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
