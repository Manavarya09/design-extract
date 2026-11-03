import { Plus_Jakarta_Sans, Geist_Mono, Caveat } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { STATIC_SITE } from '../lib/static-site.js';
import SponsorSlot from './components/SponsorSlot';
import StructuredData from './components/StructuredData';
import StarCount from './components/StarCount';
import MobileMenu from './components/MobileMenu';
import AccountMenu from './components/account/AccountMenu';
import SiteChrome from './components/SiteChrome';
import NavLinks from './components/NavLinks';
import RevealObserver from './components/RevealObserver';
import PaywallDialog from './components/account/PaywallDialog';
import WelcomeDialog from './components/onboarding/WelcomeDialog';
import {
  SITE_URL,
  SITE_NAME,
  SITE_TITLE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
} from './seo-config';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

// Handwritten accent for one or two words per page, never body copy.
const script = Caveat({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-script',
  display: 'swap',
  // Used for a word or two, never above-the-fold body text: don't let it
  // compete with the main face for bandwidth on first load.
  preload: false,
});

const mono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
  preload: false, // code samples sit below the fold
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    // Pages pass their full title (most end in "— designlang"), so the
    // template adds nothing; '%s — designlang' doubled the brand.
    template: '%s',
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: 'Manav Arya Singh', url: 'https://manavaryasingh.com' }],
  creator: 'Manav Arya Singh',
  publisher: 'Manav Arya Singh',
  applicationName: SITE_NAME,
  category: 'developer tools',
  generator: 'Next.js',
  // './' resolves to each page's own path: a page that sets no canonical of
  // its own points at itself, never at the homepage.
  alternates: { canonical: './' },
  openGraph: {
    type: 'website',
    url: './',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: 'en_US',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'designlang', type: 'image/png' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/opengraph-image'],
    creator: '@manavaryasingh',
    site: '@manavaryasingh',
  },
  robots: {
    index: true, follow: true, nocache: false,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
    ],
    shortcut: '/favicon.ico',
    apple: { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  },
  manifest: '/site.webmanifest',
  formatDetection: { email: false, address: false, telephone: false },
};

export const viewport = {
  themeColor: '#ececee',
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light',
};

async function fetchStars() {
  try {
    const res = await fetch('https://api.github.com/repos/Manavarya09/design-extract', {
      headers: {
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'designlang-website',
        // Optional: the unauthenticated limit is easy to hit from a build machine.
        ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
      },
      next: { revalidate: 1800 },
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data.stargazers_count === 'number') return data.stargazers_count;
    }
    // Rate-limited: ask the cached mirror instead.
    const alt = await fetch('https://ungh.cc/repos/Manavarya09/design-extract', { next: { revalidate: 1800 } });
    if (!alt.ok) return null;
    const stars = (await alt.json())?.repo?.stars;
    return typeof stars === 'number' ? stars : null;
  } catch {
    return null;
  }
}


async function Nav() {
  const stars = await fetchStars();
  return (
    <div className="nav-wrap">
      <header className="nav" role="banner">
        <a href="/" className="nav-brand dl-lockup" aria-label="designlang home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand-mark.svg" alt="" width={20} height={20} />
          <span>designlang</span>
        </a>

        <NavLinks />

        <div className="nav-right">
          <a
            href="https://github.com/Manavarya09/design-extract"
            target="_blank"
            rel="noreferrer"
            className="nav-stars"
            aria-label="Star designlang on GitHub"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>
            </svg>
            <StarCount initial={stars} />
          </a>
          <AccountMenu />
          <MobileMenu stars={stars} />
        </div>
      </header>
    </div>
  );
}

function Footer() {
  return (
    <footer className="ftr">
      <div className="ftr-cta">
        <h2>Open your first re-theme pull request</h2>
        <a href="/retheme" className="btn-pill">
          Re-theme my app
          <span className="btn-pill-arrow" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
          </span>
        </a>
      </div>
      <div className="wrap ftr-grid">
        <div className="ftr-brand">
          <a href="/" className="ftr-mark dl-lockup" aria-label="designlang">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mark-dark.svg" alt="" width={23} height={23} />
            <span>designlang</span>
          </a>
          <p className="ftr-tag">
            Re-theme your app to any site’s design, keep your AI on-brand, and know when a competitor changes. The CLI that reads the sites is free.
          </p>
          <div className="ftr-actions">
            <a className="btn btn-sm" href="https://www.npmjs.com/package/designlang" target="_blank" rel="noreferrer">npm i designlang</a>
            <a className="btn btn-sm" href="https://github.com/Manavarya09/design-extract" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>

        <div className="ftr-cols">
          <div className="ftr-col">
            <span className="ftr-title">The three jobs</span>
            <a href="/retheme">Re-theme</a>
            <a href="/guard">Brand Guard</a>
            <a href="/intel">Competitor intel</a>
            <a href="/features">Features by job</a>
            <a href="/pricing">Pricing</a>
            <span className="ftr-title" style={{ marginTop: 14 }}>Inside the jobs</span>
            <a href="/features/verified-clone">Verified Clone</a>
            <a href="/features/brand-context">Brand Context</a>
            <a href="/features/design-debt">Design Debt Score</a>
            <a href="/features/competitor-watch">Competitor Watch</a>
            <a href="/features/monitoring">Monitoring</a>
            <a href="/features/time-machine">Time Machine</a>
            <a href="/features/deep-crawl">Deep Crawl</a>
            <a href="/features/agency">Agency</a>
          </div>
          <div className="ftr-col">
            <span className="ftr-title">Free tools</span>
            <a href="/watch">Watch it read</a>
            <a href="/gallery">Gallery</a>
            <a href="/studio">Studio</a>
            <a href="/motion">Motion analyzer</a>
            <a href="/spec">DESIGN.md spec</a>
            <a href="/integrations">Integrations</a>
            <a href="/vs/design-extractor">vs design-extractor</a>
            <a href="/compare/dembrandt">vs Dembrandt</a>
          </div>
          <div className="ftr-col">
            <span className="ftr-title">Docs</span>
            <a href="/docs">Help center</a>
            <a href="/docs/cli-reference">CLI reference</a>
            <a href="/docs/api">API reference</a>
            <a href="/docs/mcp">MCP setup</a>
            <a href="/changelog">Changelog</a>
            <span className="ftr-title" style={{ marginTop: 14 }}>Install</span>
            <a href="https://www.npmjs.com/package/designlang" target="_blank" rel="noreferrer">npm</a>
            <a href="https://github.com/Manavarya09/design-extract" target="_blank" rel="noreferrer">GitHub source</a>
            <a href="https://github.com/Manavarya09/design-extract/releases" target="_blank" rel="noreferrer">Releases</a>
            <a href="https://github.com/Manavarya09/design-extract/blob/main/CHANGELOG.md" target="_blank" rel="noreferrer">Changelog</a>
          </div>
          <div className="ftr-col">
            <span className="ftr-title">Integrations</span>
            <a href="/features#mcp">Claude Code (MCP)</a>
            <a href="/features#mcp">Cursor (MCP)</a>
            <a href="/features#mcp">Windsurf (MCP)</a>
            <a href="/docs/figma-plugin">Figma plugin</a>
            <a href="/docs/github-action">GitHub Action</a>
            <a href="/docs/chrome-extension">Chrome extension</a>
          </div>
          <div className="ftr-col">
            <span className="ftr-title">Crawlers</span>
            <a href="/llms.txt">llms.txt</a>
            <a href="/sitemap.xml">sitemap.xml</a>
            <a href="/robots.txt">robots.txt</a>
            <a href="/badge/stripe.com" target="_blank" rel="noreferrer">badge api</a>
          </div>
        </div>

        <div className="ftr-bottom">
          <div className="ftr-bottom-left">
            <span>Built by <a href="https://www.manavaryasingh.com" target="_blank" rel="noreferrer">Manav Arya Singh</a></span>
          </div>
          <div className="ftr-bottom-right">
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <span>© {new Date().getFullYear()} designlang. MIT licensed.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }) {
  const adsenseClient =
    process.env.NEXT_PUBLIC_SPONSOR_PROVIDER === 'adsense'
      ? process.env.NEXT_PUBLIC_ADSENSE_CLIENT
      : null;

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${script.variable}`} suppressHydrationWarning>
      <head>
        <link rel="author" href="https://manavaryasingh.com" />
        <link rel="me" href="https://github.com/Manavarya09" />
        {/* Scroll reveals and the homepage mocks wait only once JS is running
            and motion is allowed; reveals are forced visible after 3s and the
            mocks played after 6s if their observer never starts. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){var d=document.documentElement;d.classList.add('js-anim','play-ready');setTimeout(function(){if(!d.dataset.play)document.querySelectorAll('[data-play]').forEach(function(e){e.classList.add('is-playing')})},6000)}}catch(e){}",
          }}
        />
        <StructuredData />
        {adsenseClient ? (
          // eslint-disable-next-line @next/next/no-sync-scripts
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
          />
        ) : null}
      </head>
      <body>
        {/* App routes get the app shell instead of the marketing nav and footer. */}
        <SiteChrome nav={<Nav />} footer={<Footer />} extras={<SponsorSlot />}>
          {children}
        </SiteChrome>
        <PaywallDialog />
        <WelcomeDialog />
        <RevealObserver />
        {/* Vercel-only scripts: they 404 on the static site. */}
        {!STATIC_SITE && <Analytics />}
        {!STATIC_SITE && <SpeedInsights />}
      </body>
    </html>
  );
}
