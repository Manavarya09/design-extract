import { Plus_Jakarta_Sans, Geist_Mono, Caveat } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { STATIC_SITE } from '../lib/static-site.js';
import SponsorSlot from './components/SponsorSlot';
import StructuredData from './components/StructuredData';
import StarCount from './components/StarCount';
import MobileMenu from './components/MobileMenu';
import SiteChrome from './components/SiteChrome';
import AccountButton from './components/public/AccountButton';
import SignInDialog from './components/public/SignInDialog';
import FooterCta from './components/public/FooterCta';
import NavLinks from './components/NavLinks';
import SiteTheme from './components/SiteTheme';
import StyledJsxRegistry from './registry';
import RevealObserver from './components/RevealObserver';
import {
  SITE_URL,
  SITE_NAME,
  SITE_TITLE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
} from './seo-config';
import './globals.css';
import Art from './components/Art';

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
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark light',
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
          <SiteTheme />
          <AccountButton />
          <a href="/docs/getting-started" className="nav-cta">Get the CLI</a>
          <MobileMenu stars={stars} />
        </div>
      </header>
    </div>
  );
}

function Footer() {
  return (
    <footer className="ftr">
      <Art name="footer" className="ftr-art" sizes="100vw" alt="" />
      <div className="ftr-cta">
        <h2>Measure any page. Check every screen you ship.</h2>
        <FooterCta />
      </div>
      <div className="wrap ftr-grid">
        <div className="ftr-brand">
          <a href="/" className="ftr-mark dl-lockup" aria-label="designlang">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mark-dark.svg" alt="" width={23} height={23} />
            <span>designlang</span>
          </a>
          <p className="ftr-tag">
            Measures any site in a real browser, scores how generic it looks, and checks AI-built UI against your brand.
          </p>
          <div className="ftr-actions">
            <a className="btn btn-sm" href="https://www.npmjs.com/package/designlang" target="_blank" rel="noreferrer">npm i designlang</a>
            <a className="btn btn-sm" href="https://github.com/Manavarya09/design-extract" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>

        <nav className="ftr-cols" aria-label="Footer">
          <div className="ftr-col">
            <span className="ftr-title">Product</span>
            <a href="/features">Features</a>
            <a href="/gallery">Gallery</a>
            <a href="/studio">Studio</a>
            <a href="/motion">Motion</a>
            <a href="/design-systems">Design systems</a>
            <a href="/compare">Compare</a>
            <a href="/pricing">Pricing</a>
            <a href="/library">Component library</a>
            <a href="/packs">Website pack</a>
            <a href="/sponsors">Sponsor</a>
          </div>
          <div className="ftr-col">
            <span className="ftr-title">Free tools</span>
            <a href="/slop">Slop Score</a>
            <a href="/leaderboard">AI Design Leaderboard</a>
            <a href="/design-index">Design Index</a>
            <a href="/bench">DesignBench</a>
            <a href="/labs">Labs</a>
          </div>
          <div className="ftr-col">
            <span className="ftr-title">Developers</span>
            <a href="/docs">Help center</a>
            <a href="/guides">Guides</a>
            <a href="/docs/cli-reference">CLI reference</a>
            <a href="/docs/mcp">MCP for Claude Code, Cursor, Windsurf</a>
            <a href="/docs/github-action">GitHub Action</a>
            <a href="/docs/figma-plugin">Figma plugin</a>
            <a href="/spec">DESIGN.md spec</a>
            <a href="/changelog">Changelog</a>
            <a href="/blog/mcp-launch">Blog: the MCP launch</a>
          </div>
          <div className="ftr-col">
            <span className="ftr-title">Contact</span>
            <a href="/contact">Contact</a>
            <a href="mailto:manav@designlang.app">manav@designlang.app</a>
            <a href="https://x.com/manavaryasingh" target="_blank" rel="noreferrer">X, @manavaryasingh</a>
            <a href="https://www.linkedin.com/company/designlang" target="_blank" rel="noreferrer">LinkedIn</a>
            <a href="https://github.com/Manavarya09/design-extract/issues" target="_blank" rel="noreferrer">Report a bug</a>
          </div>
        </nav>
      </div>

      {/* Our own design system, as designlang reads it. */}
      <div className="ftr-self">
        <div className="wrap ftr-self-head">
          <span>designlang, read by designlang</span>
          <span>Plus Jakarta Sans · 0px corners · 5 colours</span>
        </div>
        <ol className="ftr-self-band" aria-label="designlang's colours">
          {[
            ['Ink', '#1b1d3a'],
            ['Violet', '#8a4fe0'],
            ['Lilac', '#c9a8f5'],
            ['Lime', '#d4f56b'],
            ['Ground', '#ececee'],
          ].map(([name, hex]) => (
            <li key={hex} style={{ background: hex }}>
              <b>{name}</b>
              <code>{hex}</code>
            </li>
          ))}
        </ol>
      </div>

      <div className="wrap">
        <div className="ftr-bottom">
          <div className="ftr-bottom-left">
            <span>Built by <a href="https://www.manavaryasingh.com" target="_blank" rel="noreferrer">Manav Arya Singh</a></span>
            {/* A paid placement, so the link is marked sponsored, as search engines ask. */}
            <span>Sponsored by <a href="https://byteful.com/" target="_blank" rel="sponsored noopener">Byteful</a></span>
          </div>
          <div className="ftr-bottom-right">
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="/acceptable-use">Acceptable use</a>
            <a href="/takedown">Takedown</a>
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
        {/* The site is dark unless the visitor chose light: set before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('dl-site-theme')==='light')document.documentElement.dataset.site='light'}catch(e){}" }} />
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
          <StyledJsxRegistry>{children}</StyledJsxRegistry>
        </SiteChrome>
        <SignInDialog />
        <RevealObserver />
        {/* Vercel-only scripts: they 404 on the static site. */}
        {!STATIC_SITE && <Analytics />}
        {!STATIC_SITE && <SpeedInsights />}
      </body>
    </html>
  );
}
