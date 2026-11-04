import { SITE_URL } from '../seo-config';
import { PLAN, PLANS, FOUNDING, FREE_VERIFY_RUNS } from '../../lib/plan.js';
import PricingPlans from './PricingPlans';
import Art from '../components/Art';

export const metadata = {
  title: 'Pricing — designlang',
  description: `The CLI and every measuring tool are free. Pro is ${PLAN.price} a month: your AI editor checks every screen against your confirmed brand and fixes what drifts. Team ${PLANS.team.price}, Agency from ${PLANS.agency.price}. Founding offer: Pro at ${FOUNDING.price} a year for the first ${FOUNDING.limit} buyers.`,
  alternates: { canonical: `${SITE_URL}/pricing` },
};

const FAQ = [
  {
    q: 'What is free, for good?',
    a: (
      <>
        The CLI and its MCP server, under the MIT licence: extraction, every output format, <code>designlang slop</code> and{' '}
        <code>designlang verify-ui</code> on your own machine. The Slop Score, the Design Index, the AI Design Leaderboard
        and DesignBench are free on the site.
      </>
    ),
  },
  {
    q: 'What do I pay for?',
    a: `Checks that run again and again: hosted checks from your editor with a fix for every issue, pull request checks, the originality check, agency reports and Studio preview. Free accounts get ${FREE_VERIFY_RUNS} hosted checks a month to try it.`,
  },
  {
    q: 'What does "confirmed brand" mean?',
    a: 'designlang reads your own site, you check the colours, fonts and corners it measured, fix anything it got wrong, and confirm. Every check runs against that confirmed version, so a measuring miss never turns into a wrong pull request comment.',
  },
  {
    q: 'How does the founding offer work?',
    a: `Pro, billed yearly at ${FOUNDING.price} instead of ${PLAN.yearlyPrice}, for the first ${FOUNDING.limit} buyers. The price stays as long as your subscription does. When ${FOUNDING.limit} are sold, the offer closes.`,
  },
  {
    q: 'How do Team seats work?',
    a: `Team includes 5 seats; each extra seat is ${PLANS.team.extraSeat} a month. Everyone shares one confirmed brand and ${PLANS.team.credits.toLocaleString('en-US')} credits a month.`,
  },
  {
    q: 'Can I cancel?',
    a: 'Any time: Pro from your account page, Team and Agency from the workspace page. You keep the plan until the end of the period you paid for.',
  },
  {
    q: 'Who handles payment?',
    a: 'Dodo Payments, our merchant of record. They take the payment, handle sales tax and GST, and send the receipt. designlang never sees your card details.',
  },
];

export default function PricingPage() {
  return (
    <main className="acct-page">
      <Art name="pricing" className="price-art" sizes="(max-width: 900px) 100vw, 1100px" priority />
      <h1 className="acct-title">Measuring is free. Checking every screen is Pro.</h1>
      <p className="acct-lede">
        Read any site, score any page and browse the index without paying. Pay when you want your editor and your pull
        requests checked against your brand, every time, with a fix for each issue.
      </p>

      <PricingPlans />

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
