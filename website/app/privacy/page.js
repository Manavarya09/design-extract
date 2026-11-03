import { SITE_URL } from '../seo-config';

export const metadata = {
  title: 'Privacy policy — designlang',
  description: 'What designlang.app collects when you sign in and run a site, why, and who processes it.',
  alternates: { canonical: `${SITE_URL}/privacy` },
};

const UPDATED = '3 November 2026';

export default function PrivacyPage() {
  return (
    <main className="acct-page legal">
      <h1 className="acct-title">Privacy policy</h1>
      <p className="acct-lede">Last updated {UPDATED}. This covers designlang.app. The designlang CLI runs on your own machine and sends nothing to us.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Your account.</strong> When you sign in with GitHub or Google we receive your email address and the account ID from that provider. We don't get your password.</li>
        <li><strong>Your runs.</strong> For each live run on the website we store the site URL you ran, which tool you used (extract, motion or studio) and when. This is your run history on the account page and how we count your free runs and your monthly credits.</li>
        <li><strong>Your plan.</strong> If you subscribe, we store your subscription status, renewal date and the customer ID from our payment provider. We never see or store your card details.</li>
        <li><strong>Extraction results.</strong> The design data read from a public site (colours, type, spacing) is cached for 24 hours so repeat reads are fast. It describes the public site, not you.</li>
      </ul>

      <h2>Why we use it</h2>
      <p>To sign you in, give you your free runs and credits, check whether you have an active plan, show your history, and keep the service from being overloaded. We don't sell your data, show ads based on it, or use it to train models.</p>

      <h2>Who processes it</h2>
      <ul>
        <li><strong>Supabase</strong> stores accounts and run history (Mumbai region).</li>
        <li><strong>Dodo Payments</strong> is the merchant of record for subscriptions. It handles checkout, card details, invoices and tax under its own privacy policy.</li>
        <li><strong>Cloudflare</strong> serves the website.</li>
        <li><strong>Oracle Cloud</strong> hosts the server that runs live reads.</li>
        <li><strong>GitHub and Google</strong> handle sign-in under their own policies.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>Account data and run history stay while your account exists. Cached extraction results expire after 24 hours. Payment records are kept by Dodo Payments as the law requires.</p>

      <h2>Your choices</h2>
      <p>You can cancel your plan any time from your account page. To see, export or delete your account and run history, email us and we'll do it within 30 days. Deleting your account also removes your run history.</p>

      <h2>Contact</h2>
      <p>designlang is run by Manav Arya Singh, India. Email <a href="mailto:manavarya0178@gmail.com">manavarya0178@gmail.com</a>.</p>
    </main>
  );
}
