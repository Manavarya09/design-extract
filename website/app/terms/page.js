import { SITE_URL } from '../seo-config';
import { PLAN, FREE_RUNS } from '../../lib/plan.js';

export const metadata = {
  title: 'Terms of service — designlang',
  description: 'The terms for using designlang.app and the Pro plan.',
  alternates: { canonical: `${SITE_URL}/terms` },
};

const UPDATED = '3 November 2026';

export default function TermsPage() {
  return (
    <main className="acct-page legal">
      <h1 className="acct-title">Terms of service</h1>
      <p className="acct-lede">Last updated {UPDATED}. By using designlang.app you agree to these terms. The designlang CLI is separate open-source software under the MIT licence.</p>

      <h2>The service</h2>
      <p>designlang.app opens a public web page in a real browser and reports its design system: colours, type, spacing, motion and components. Signed-in users get {FREE_RUNS} free live runs. After that, live runs on the website need the {PLAN.name} plan.</p>

      <h2>The {PLAN.name} plan</h2>
      <ul>
        <li>{PLAN.name} costs {PLAN.price} a {PLAN.period} or {PLAN.yearlyPrice} a year, billed in advance for the period you pick until you cancel. Prices may include tax added at checkout.</li>
        <li>Payments are processed by Dodo Payments, our merchant of record, which also issues your invoices.</li>
        <li>You can cancel any time from your account page. You keep {PLAN.name} until the end of the period you paid for, and you won't be charged again.</li>
        <li>If something went wrong with a charge, email us within 14 days and we'll make it right, including a refund where it's fair.</li>
        <li>{PLAN.name} includes {PLAN.credits} credits a month. One credit is one extraction, motion or studio run. Credits reset on the 1st of each month (UTC) and don't roll over. A run that fails to deliver a result gives its credit back. To keep the service working for everyone, we may slow or pause runs that look automated or abusive.</li>
      </ul>

      <h2>Your responsibilities</h2>
      <ul>
        <li>Only run sites you're allowed to access, and respect their terms and the law.</li>
        <li>Don't use the service to attack, overload or scrape sites at scale, or to get around our limits.</li>
        <li>Extracted tokens describe someone else's design. You're responsible for how you use them, including trademarks and copyright.</li>
      </ul>

      <h2>No warranty</h2>
      <p>The service is provided as is. Extraction reads what a page renders and can be incomplete or wrong. We aren't liable for indirect losses, and our total liability is limited to what you paid us in the last three months.</p>

      <h2>Changes and ending</h2>
      <p>We may update these terms and will note the date above. We may suspend accounts that break them. You can stop using the service and delete your account any time.</p>

      <h2>Contact</h2>
      <p>designlang is run by Manav Arya Singh, India. Email <a href="mailto:manavarya0178@gmail.com">manavarya0178@gmail.com</a>.</p>
    </main>
  );
}
