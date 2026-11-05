import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { notFound } from 'next/navigation';
import GalleryTabs from './GalleryTabs';
import CopyAgentPrompt from './CopyAgentPrompt';
import MotionLab from './MotionLab';
import BrandLogo from '../../components/BrandLogo';
import { loadBrands, getBrand } from '../../../lib/brands/brands.js';
import { SpecimenHero, SpecimenColour, SpecimenSpace, SpecimenType, SpecimenMotion } from '../../components/brand/Specimen';
import { SpecimenNav } from '../../components/brand/SpecimenClient';
import { pageMeta } from '../../../lib/seo/meta.js';
import JsonLd from '../../components/marketing/JsonLd';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';

export const revalidate = 86400;
export const dynamic = 'force-static';

const FEATURED = {
  'stripe-com':  { host: 'stripe.com'  },
  'linear-app':  { host: 'linear.app'  },
  'vercel-com':  { host: 'vercel.com'  },
  'notion-so':   { host: 'notion.so'   },
  'figma-com':   { host: 'figma.com'   },
  'apple-com':   { host: 'apple.com'   },
  'arc-net':     { host: 'arc.net'     },
  'spotify-com': { host: 'spotify.com' },
  'github-com':      { host: 'github.com'      },
  'airbnb-com':      { host: 'airbnb.com'      },
  'openai-com':      { host: 'openai.com'      },
  'tailwindcss-com': { host: 'tailwindcss.com' },
  'anthropic-com':   { host: 'anthropic.com'   },
  // ── v13 expansion — pre-rendered brand books under public/gallery/<slug>/ ──
  'raycast-com':     { host: 'raycast.com'     },
  'supabase-com':    { host: 'supabase.com'    },
  'framer-com':      { host: 'framer.com'      },
  'resend-com':      { host: 'resend.com'      },
  'clerk-com':       { host: 'clerk.com'       },
  'cal-com':         { host: 'cal.com'         },
  'discord-com':     { host: 'discord.com'     },
  'netflix-com':     { host: 'netflix.com'     },
  'duolingo-com':    { host: 'duolingo.com'    },
  'coinbase-com':    { host: 'coinbase.com'    },
  'loom-com':        { host: 'loom.com'        },
  'webflow-com':     { host: 'webflow.com'     },
  'postman-com':     { host: 'postman.com'     },
  'replit-com':      { host: 'replit.com'      },
  'railway-app':     { host: 'railway.app'     },
  'render-com':      { host: 'render.com'      },
  'mintlify-com':    { host: 'mintlify.com'    },
  'posthog-com':     { host: 'posthog.com'     },
  'sentry-io':       { host: 'sentry.io'       },
  'perplexity-ai':   { host: 'perplexity.ai'   },
  'ramp-com':        { host: 'ramp.com'        },
  'retool-com':      { host: 'retool.com'      },
  'planetscale-com': { host: 'planetscale.com' },
  'v0-dev':          { host: 'v0.dev'          },
};

export function generateStaticParams() {
  return Object.keys(FEATURED).map((slug) => ({ slug }));
}

function galleryDirs(slug) {
  return [
    join(process.cwd(), 'public', 'gallery', slug),
    join(process.cwd(), 'website', 'public', 'gallery', slug),
    join(process.cwd(), 'design-extract', 'website', 'public', 'gallery', slug),
  ];
}

async function findFile(slug, suffix) {
  for (const d of galleryDirs(slug)) {
    try {
      const files = await readdir(d);
      const hit = files.find((f) => f.endsWith(suffix));
      if (hit) return await readFile(join(d, hit), 'utf-8');
    } catch { /* try next */ }
  }
  return null;
}

async function listFiles(slug) {
  for (const d of galleryDirs(slug)) {
    try {
      const all = await readdir(d, { withFileTypes: true });
      const flat = [];
      for (const f of all) {
        if (f.isDirectory()) {
          try {
            // One level deep, files only: nested folders (.claude/skills,
            // .cursor/rules, wordpress-theme/templates) are not downloadable.
            const sub = await readdir(join(d, f.name), { withFileTypes: true });
            for (const s of sub) if (s.isFile()) flat.push(`${f.name}/${s.name}`);
          } catch { /* skip */ }
        } else {
          flat.push(f.name);
        }
      }
      return flat.sort();
    } catch { /* try next */ }
  }
  return [];
}

async function readPrompt(slug, name) {
  for (const d of galleryDirs(slug)) {
    try {
      const dirs = await readdir(d);
      const promptDir = dirs.find((f) => f.endsWith('-prompts'));
      if (promptDir) {
        const path = join(d, promptDir, name);
        try { return await readFile(path, 'utf-8'); } catch { /* missing */ }
      }
    } catch { /* try next */ }
  }
  return null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const meta = FEATURED[slug];
  if (!meta) return { title: 'Brand not found — designlang' };
  const host = meta.host;
  const b = loadBrands().find((x) => x.slug === slug);
  // The /design-system/<brand> page targets "<brand> design system"; this one
  // is the full artefact kit, so it is titled for that and links across.
  const long = `${host} brand kit: brand book, motion and AI prompts`;
  return {
    ...pageMeta({
      title: long.length <= 60 ? long : `${host} brand kit and AI prompts — designlang`,
      description: `Every file designlang wrote for ${host}: brand-book PDF, motion lab, component anatomy, icons, voice, MCP payload and prompts for v0, Cursor and Claude.`,
      path: `/gallery/${slug}`,
      // The matching design-system page's card shows this brand's colours.
      ...(b?.valid ? { image: `/design-system/${b.page}/opengraph-image`, imageAlt: `${b.name} design system, read by designlang` } : {}),
    }),
    // A capture of a bot-check page is not the brand's design: keep it out of search.
    ...(b?.blocked ? { robots: { index: false, follow: true } } : {}),
  };
}

const fmtPx = (v) => (/[a-z%]$/i.test(String(v)) ? String(v) : `${v}px`);

function pickPalette(tokens) {
  const out = [];
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return;
    if (node.$value && node.$type === 'color' && typeof node.$value === 'string' && node.$value.startsWith('#')) {
      out.push({ path, hex: node.$value });
      return;
    }
    for (const k of Object.keys(node)) { if (!k.startsWith('$')) walk(node[k], path ? `${path}.${k}` : k); }
  };
  walk(tokens?.primitive?.color, 'primitive.color');
  const seen = new Set();
  return out.filter(({ hex }) => { const k = hex.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 18);
}

function pickRadii(tokens) {
  const out = [];
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return;
    if (node.$value !== undefined && (node.$type === 'dimension' || node.$type === undefined)) { out.push({ path, value: String(node.$value) }); return; }
    for (const k of Object.keys(node)) { if (!k.startsWith('$')) walk(node[k], path ? `${path}.${k}` : k); }
  };
  walk(tokens?.primitive?.radius, '');
  return out;
}

function pickSpacing(tokens) {
  const out = [];
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return;
    if (node.$value !== undefined) { out.push({ path, value: String(node.$value) }); return; }
    for (const k of Object.keys(node)) { if (!k.startsWith('$')) walk(node[k], path ? `${path}.${k}` : k); }
  };
  walk(tokens?.primitive?.spacing, '');
  return out.slice(0, 12);
}

function pickFont(tokens) {
  const f = tokens?.primitive?.fontFamily;
  if (!f) return null;
  for (const k of Object.keys(f || {})) { if (f[k]?.$value) return { name: k, value: f[k].$value }; }
  return null;
}

function fileGroup(name) {
  if (name === 'brand.html') return 'brand';
  if (/-DESIGN\.md$/.test(name)) return 'spec';
  if (/-design-tokens\.json$/.test(name)) return 'tokens';
  if (/-tailwind\.config\.js$/.test(name)) return 'tokens';
  if (/-variables\.css$/.test(name)) return 'tokens';
  if (/-shadcn-theme\.css$/.test(name)) return 'tokens';
  if (/-figma-variables\.json$/.test(name)) return 'tokens';
  if (/-theme\.js$/.test(name)) return 'tokens';
  if (/-wordpress-theme\.json$/.test(name)) return 'tokens';
  if (/-anatomy\.tsx$/.test(name)) return 'anatomy';
  if (/-voice\.json$/.test(name)) return 'voice';
  if (/-motion-tokens\.json$/.test(name)) return 'motion';
  if (/-icon-system\.json$/.test(name)) return 'icons';
  if (/-form-states\.json$/.test(name)) return 'states';
  if (/-mcp\.json$/.test(name)) return 'mcp';
  if (/-design-language\.md$/.test(name)) return 'spec';
  if (/-intent\.json$/.test(name)) return 'intent';
  if (/-library\.json$/.test(name)) return 'intent';
  if (/-stack-intel\.json$/.test(name)) return 'intent';
  if (/-seo\.json$/.test(name)) return 'intent';
  if (/-visual-dna\.json$/.test(name)) return 'intent';
  if (/-preview\.html$/.test(name)) return 'spec';
  if (name.startsWith(/.+-prompts\//.test(name) ? '' : '__')) return 'prompts';
  if (name.includes('-prompts/')) return 'prompts';
  return 'other';
}

const GROUP_LABEL = {
  brand:    'Brand book',
  spec:     'Spec',
  tokens:   'Tokens & emitters',
  anatomy:  'Anatomy',
  voice:    'Voice',
  motion:   'Motion',
  icons:    'Icons',
  states:   'Form states',
  mcp:      'MCP / Agent rules',
  intent:   'Page intel',
  prompts:  'Prompt pack',
  other:    'Other',
};

export default async function GalleryBrandPage({ params }) {
  const { slug } = await params;
  const meta = FEATURED[slug];
  if (!meta) notFound();

  const [
    tokensRaw, designMd, designLanguageMd, voiceRaw, motionRaw, intentRaw,
    tailwindCfg, cssVars, shadcnCss, themeJs, wpThemeRaw, figmaVarsRaw,
    anatomyTsx, mcpRaw, iconRaw, formStatesRaw,
    libraryRaw, stackIntelRaw, seoRaw, visualDnaRaw,
    promptV0, promptLovable, promptCursor, promptClaude, promptRecipeButton, promptRecipeCard,
    agentPromptRaw,
    fileList,
  ] = await Promise.all([
    findFile(slug, '-design-tokens.json'),
    findFile(slug, '-DESIGN.md'),
    findFile(slug, '-design-language.md'),
    findFile(slug, '-voice.json'),
    findFile(slug, '-motion-tokens.json'),
    findFile(slug, '-intent.json'),
    findFile(slug, '-tailwind.config.js'),
    findFile(slug, '-variables.css'),
    findFile(slug, '-shadcn-theme.css'),
    findFile(slug, '-theme.js'),
    findFile(slug, '-wordpress-theme.json'),
    findFile(slug, '-figma-variables.json'),
    findFile(slug, '-anatomy.tsx'),
    findFile(slug, '-mcp.json'),
    findFile(slug, '-icon-system.json'),
    findFile(slug, '-form-states.json'),
    findFile(slug, '-library.json'),
    findFile(slug, '-stack-intel.json'),
    findFile(slug, '-seo.json'),
    findFile(slug, '-visual-dna.json'),
    readPrompt(slug, 'v0.txt'),
    readPrompt(slug, 'lovable.txt'),
    readPrompt(slug, 'cursor.md'),
    readPrompt(slug, 'claude-artifacts.md'),
    readPrompt(slug, 'recipe-button.md'),
    readPrompt(slug, 'recipe-card.md'),
    findFile(slug, '-AGENT.md'),
    listFiles(slug),
  ]);

  const tokens = tokensRaw ? JSON.parse(tokensRaw) : null;
  const voice  = voiceRaw  ? JSON.parse(voiceRaw)  : null;
  const motion = motionRaw ? JSON.parse(motionRaw) : null;
  const intent = intentRaw ? JSON.parse(intentRaw) : null;
  const icons  = iconRaw   ? JSON.parse(iconRaw)   : null;

  const palette = pickPalette(tokens);
  const radii   = pickRadii(tokens);
  const spacing = pickSpacing(tokens);
  const font    = pickFont(tokens);

  const host = meta.host;
  const url = `https://${host}`;
  const dsPage = loadBrands().find((x) => x.slug === slug && x.valid)?.page;
  const brand = dsPage ? getBrand(dsPage) : null;
  const primary = palette[0]?.hex || '#7f1d1d';
  const accent  = palette[1]?.hex || '#dc2626';

  // Brand-book links only for files this brand actually has.
  const brandHtml = fileList.includes(`${slug}.brand.html`) ? `${slug}.brand.html`
    : fileList.includes('brand.html') ? 'brand.html' : null;
  const brandHtmlHref = brandHtml ? `/gallery/${slug}/${brandHtml}` : null;
  const brandPdfHref = fileList.includes(`${slug}.brand.pdf`) ? `/gallery/${slug}/${slug}.brand.pdf` : null;

  // Group files for the downloads strip
  const fileCount = fileList.length;
  const grouped = {};
  for (const f of fileList) {
    const g = fileGroup(f);
    (grouped[g] ||= []).push(f);
  }
  const groups = Object.keys(grouped).sort((a, b) =>
    Object.keys(GROUP_LABEL).indexOf(a) - Object.keys(GROUP_LABEL).indexOf(b)
  );

  // Pull a sample of CTA verbs for the voice section
  const ctaVerbs = (voice?.ctaVerbs || []).slice(0, 8);
  const headings = (voice?.headlines || voice?.headings || []).slice(0, 6);

  // Motion durations / easings as flat lists for the interactive Motion Lab.
  const motionDurations = motion?.duration
    ? Object.entries(motion.duration).map(([name, v]) => ({
        name,
        ms: v?.ms || parseInt(String(v?.$value || v || '0'), 10) || 0,
      })).filter((d) => d.ms > 0).slice(0, 8)
    : [];
  const motionEasings = motion?.easing
    ? Object.entries(motion.easing).map(([, v]) => ({
        value: v?.$value || v,
        family: v?.family || null,
      })).filter((e) => typeof e.value === 'string').slice(0, 9)
    : [];

  // Section nav: only sections this page renders, in page order.
  const hasPrompts = !!(promptV0 || promptLovable || promptCursor || promptClaude || promptRecipeButton || promptRecipeCard);
  const navItems = brand ? [
    ['spx-colour', 'Colour'],
    (brand.spacing?.length || brand.radii?.length) ? ['spx-space', 'Space'] : null,
    ['tokens', 'Tokens'],
    ['spx-type', 'Type'],
    (headings.length > 0 || ctaVerbs.length > 0) ? ['voice', 'Voice'] : null,
    (brand.motion?.easings?.length || brand.motion?.durations?.length) ? ['spx-motion', 'Motion'] : null,
    anatomyTsx ? ['anatomy', 'Anatomy'] : null,
    icons ? ['icons', 'Icons'] : null,
    agentPromptRaw ? ['agent', 'Agent'] : null,
    hasPrompts ? ['prompts', 'Prompts'] : null,
    fileCount > 0 ? ['downloads', 'Files'] : null,
  ].filter(Boolean) : [];

  return (
    <main className={brand ? 'spx-skin' : undefined}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Gallery', '/gallery'], [`${meta.host} brand kit`, `/gallery/${slug}`]])] }} />
      {brand ? (
        <>
          <SpecimenHero
            b={brand}
            eyebrow={<a href="/gallery" className="spx-back">Gallery</a>}
            actions={<>
              {brandPdfHref ? <a href={brandPdfHref} className="btn" download={`${host}-brand.pdf`}>Download the brand book</a> : null}
              {brandHtmlHref ? <a href={brandHtmlHref} target="_blank" rel="noreferrer" className="btn">Open the brand book</a> : null}
              <a href={`/design-system/${dsPage}`} className="btn">Colours, type and tokens</a>
              <a href="#downloads" className="btn">All {fileCount} files</a>
            </>}
          />
          <SpecimenNav items={navItems} />
          <SpecimenColour b={brand} />
          <SpecimenSpace b={brand} />
        </>
      ) : (
      <>
      <section className="gb-hero">
        <div className="wrap gb-hero-inner">
          <a href="/gallery" className="gb-back">&larr; Gallery</a>
          <div className="gb-hero-card">
            <div className="gb-hero-row">
              <div className="gb-hero-logo" style={{ background: primary }}>
                <BrandLogo host={host} background={primary} className="gb-hero-mark" />
              </div>
              <div className="gb-hero-text">
                <p className="eyebrow" style={{ marginBottom: 6 }}>Extracted &middot; {fileCount} artefacts</p>
                <h1 className="h1 gb-hero-h1">{host}</h1>
                <p className="lede" style={{ marginTop: 10 }}>
                  Live extraction of <a href={url} target="_blank" rel="noreferrer" className="gb-link">{url}</a>:
                  tokens, emitters, anatomy, icons, voice, motion, MCP server, AGENTS.md, prompt pack and a 13-chapter brand book.
                  Generated with one command.
                </p>
                <div className="gb-hero-cta">
                  {brandPdfHref ? (
                    <a href={brandPdfHref} className="btn-pill" download={`${host}-brand.pdf`}>
                      Download brand book PDF
                      <span className="btn-pill-arrow" aria-hidden>
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3v9M5 8l4 4 4-4M4 15h10" /></svg>
                      </span>
                    </a>
                  ) : null}
                  {brandHtmlHref ? <a href={brandHtmlHref} target="_blank" rel="noreferrer" className="btn">Open the brand book</a> : null}
                  {dsPage ? <a href={`/design-system/${dsPage}`} className="btn btn-ghost">Colors, fonts and tokens</a> : null}
                  {agentPromptRaw ? <a href="#agent" className="btn btn-ghost">Agent prompt</a> : null}
                  <a href="#downloads" className="btn btn-ghost">All {fileCount} files</a>
                </div>
              </div>
            </div>
            <div className="gb-hero-stats">
              {intent?.intent && <div className="gb-stat"><span className="gb-stat-num">{intent.intent}</span><span className="gb-stat-label">intent</span></div>}
              {intent?.material && <div className="gb-stat"><span className="gb-stat-num">{intent.material}</span><span className="gb-stat-label">material</span></div>}
              <div className="gb-stat"><span className="gb-stat-num">{palette.length}</span><span className="gb-stat-label">colors</span></div>
              {font && <div className="gb-stat"><span className="gb-stat-num" style={{ fontFamily: `${font.value}, system-ui` }}>Aa</span><span className="gb-stat-label">{font.name}</span></div>}
            </div>
            {palette.length > 0 && (
              <div className="gb-strip" aria-hidden>
                {palette.slice(0, 8).map((c, i) => <span key={c.hex + i} style={{ background: c.hex }} />)}
              </div>
            )}
          </div>
        </div>
      </section>

      </>
      )}

      {/* Tokens & code (expanded tabs) */}
      <section className="section gb-body" id="tokens">
        <div className={`wrap gb-grid${brand ? ' is-full' : ''}`}>
          {brand ? null : (
          <aside className="gb-side">
            <header className="gb-side-head">
              <h2 className="h3" style={{ margin: 0 }}>Palette</h2>
              <span className="mono faint" style={{ fontSize: 11 }}>{palette.length} colors</span>
            </header>
            <div className="gb-swatches">
              {palette.map((c, i) => (
                <div key={c.hex + i} className="gb-swatch" title={c.path}>
                  <div className="gb-swatch-chip" style={{ background: c.hex }} />
                  <div className="gb-swatch-meta">
                    <span className="mono">color-{i + 1}</span>
                    <span className="mono faint">{c.hex}</span>
                  </div>
                </div>
              ))}
            </div>

            {radii.length > 0 && (<>
              <header className="gb-side-head" style={{ marginTop: 28 }}>
                <h2 className="h3" style={{ margin: 0 }}>Radii</h2>
                <span className="mono faint" style={{ fontSize: 11 }}>{radii.length} steps</span>
              </header>
              <div className="gb-radii">
                {radii.map((r, i) => {
                  const px = parseFloat(r.value) || 0;
                  return (
                    <div key={i} className="gb-radius">
                      <div data-keep-radius className="gb-radius-tile" style={{ borderRadius: Math.min(px, 32) }} />
                      <span className="mono">{r.path.split('.').pop()}</span>
                      <span className="mono faint">{fmtPx(r.value)}</span>
                    </div>
                  );
                })}
              </div>
            </>)}

            {spacing.length > 0 && (<>
              <header className="gb-side-head" style={{ marginTop: 28 }}>
                <h2 className="h3" style={{ margin: 0 }}>Spacing</h2>
                <span className="mono faint" style={{ fontSize: 11 }}>{spacing.length} steps</span>
              </header>
              <div className="gb-spacing">
                {spacing.map((s, i) => {
                  const px = parseFloat(s.value) || 0;
                  return (
                    <div key={i} className="gb-spacing-row">
                      <span className="mono" style={{ width: 80, color: 'var(--fg-3)' }}>{s.path.split('.').pop()}</span>
                      <span className="gb-spacing-bar" style={{ width: Math.min(px * 2, 220), background: primary }} />
                      <span className="mono faint" style={{ width: 50, textAlign: 'right' }}>{fmtPx(s.value)}</span>
                    </div>
                  );
                })}
              </div>
            </>)}
          </aside>
          )}

          <div className="gb-main">
            <GalleryTabs
              host={host}
              slug={slug}
              brandHref={brandHtmlHref}
              files={[
                // spec
                { id: 'design',     label: 'DESIGN.md',           body: designMd          || '', group: 'spec' },
                { id: 'designlang', label: 'design-language.md',  body: designLanguageMd  || '', group: 'spec' },
                // tokens & emitters
                { id: 'tokens',     label: 'design-tokens.json',  body: tokensRaw         || '', group: 'tokens' },
                { id: 'tailwind',   label: 'tailwind.config.js',  body: tailwindCfg       || '', group: 'tokens' },
                { id: 'css',        label: 'variables.css',       body: cssVars           || '', group: 'tokens' },
                { id: 'shadcn',     label: 'shadcn-theme.css',    body: shadcnCss         || '', group: 'tokens' },
                { id: 'theme',      label: 'theme.js',            body: themeJs           || '', group: 'tokens' },
                { id: 'figma',      label: 'figma-variables.json', body: figmaVarsRaw     || '', group: 'tokens' },
                { id: 'wp',         label: 'wordpress-theme.json', body: wpThemeRaw       || '', group: 'tokens' },
                // structure
                { id: 'anatomy',    label: 'anatomy.tsx',         body: anatomyTsx        || '', group: 'structure' },
                { id: 'icons',      label: 'icon-system.json',    body: iconRaw           || '', group: 'structure' },
                { id: 'states',     label: 'form-states.json',    body: formStatesRaw     || '', group: 'structure' },
                // semantic / agent
                { id: 'mcp',        label: 'mcp.json',            body: mcpRaw            || '', group: 'agent' },
                { id: 'voice',      label: 'voice.json',          body: voiceRaw          || '', group: 'agent' },
                { id: 'motion',     label: 'motion-tokens.json',  body: motionRaw         || '', group: 'agent' },
                // page intel
                { id: 'intent',     label: 'intent.json',         body: intentRaw         || '', group: 'intel' },
                { id: 'library',    label: 'library.json',        body: libraryRaw        || '', group: 'intel' },
                { id: 'stack',      label: 'stack-intel.json',    body: stackIntelRaw     || '', group: 'intel' },
                { id: 'seo',        label: 'seo.json',            body: seoRaw            || '', group: 'intel' },
                { id: 'visualdna',  label: 'visual-dna.json',     body: visualDnaRaw      || '', group: 'intel' },
                // prompts
                { id: 'prompt-v0',     label: 'prompts/v0.txt',                body: promptV0          || '', group: 'prompts' },
                { id: 'prompt-lov',    label: 'prompts/lovable.txt',           body: promptLovable     || '', group: 'prompts' },
                { id: 'prompt-cur',    label: 'prompts/cursor.md',             body: promptCursor      || '', group: 'prompts' },
                { id: 'prompt-cla',    label: 'prompts/claude-artifacts.md',   body: promptClaude      || '', group: 'prompts' },
                { id: 'recipe-btn',    label: 'prompts/recipe-button.md',      body: promptRecipeButton || '', group: 'prompts' },
                { id: 'recipe-card',   label: 'prompts/recipe-card.md',        body: promptRecipeCard   || '', group: 'prompts' },
              ].filter(t => t.body)}
            />
          </div>
        </div>
      </section>

      {/* Typography: the measured scale when we have the brand, else a sample */}
      {brand ? <SpecimenType b={brand} /> : font && (
        <section className="section" style={{ paddingTop: 32 }} id="typography">
          <div className="wrap">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 22, flexWrap: 'wrap', gap: 10 }}>
              <h2 className="h2 sec-h2"><strong>Typography</strong></h2>
              <span className="mono faint" style={{ fontSize: 12 }}>{font.value}</span>
            </header>
            <div className="card" style={{ padding: '32px 36px' }}>
              {[
                { size: 56, weight: 600, lh: 1.05, label: 'display · 56px / 600' },
                { size: 36, weight: 500, lh: 1.15, label: 'headline · 36px / 500' },
                { size: 22, weight: 400, lh: 1.35, label: 'subhead · 22px / 400' },
                { size: 16, weight: 400, lh: 1.55, label: 'body · 16px / 400' },
                { size: 12, weight: 500, lh: 1.4,  label: 'caption · 12px / 500' },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 24, padding: '14px 0', borderBottom: '1px solid var(--hairline)' }}>
                  <div style={{ fontFamily: `${font.value}, system-ui, sans-serif`, fontSize: row.size, fontWeight: row.weight, lineHeight: row.lh, color: 'var(--fg)', letterSpacing: row.size > 30 ? '-0.02em' : 'normal', textTransform: row.upper ? 'uppercase' : 'none' }}>
                    The quick brown fox jumps
                  </div>
                  <span className="mono faint" style={{ fontSize: 11, marginLeft: 'auto', whiteSpace: 'nowrap' }}>{row.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Voice */}
      {(headings.length > 0 || ctaVerbs.length > 0) && (
        <section className="section" style={{ paddingTop: 32 }} id="voice">
          <div className="wrap">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 22, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 className="h2 sec-h2"><strong>Voice</strong></h2>
                <p className="lede" style={{ margin: 0 }}>Tone, CTA verbs, headlines and pronoun stance — pulled from the live page.</p>
              </div>
              {voice?.tone && <span className="mono faint" style={{ fontSize: 12 }}>tone · {voice.tone}{voice.pronoun ? ` · ${voice.pronoun}` : ''}</span>}
            </header>

            {ctaVerbs.length > 0 && (
              <div className="card" style={{ padding: '20px 24px', marginBottom: 18 }}>
                <p className="mono faint" style={{ fontSize: 11, margin: '0 0 12px' }}>top CTA verbs</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {ctaVerbs.map((v, i) => (
                    <span key={i} className="pill mono" style={{ fontSize: 12 }}>
                      {v.value || v}
                      {typeof v === 'object' && v.count ? <span className="faint" style={{ marginLeft: 6 }}>×{v.count}</span> : null}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {headings.length > 0 && (
              <div className="grid-3">
                {headings.map((q, i) => (
                  <blockquote key={i} className="voice-quote" style={{ borderLeftColor: primary, fontSize: 16 }}>
                    &ldquo;{String(q?.text || q).slice(0, 160)}&rdquo;
                  </blockquote>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {brand ? <SpecimenMotion b={brand} labHref={`/gallery/${slug}/${slug}-motion.html`} /> : null}

      {/* Motion Lab — motionlang (the specimen's curves replace it on brand pages) */}
      {!brand && (motionDurations.length > 0 || motionEasings.length > 0) && (
        <section className="section" style={{ paddingTop: 32 }} id="motion">
          <div className="wrap">
            <header style={{ marginBottom: 22 }}>
              <p className="eyebrow" style={{ marginBottom: 8 }}>designlang Motion</p>
              <h2 className="h2 sec-h2">Motion <strong>Lab</strong></h2>
              <p className="lede" style={{ margin: 0 }}>
                Every easing curve and duration {host} ships, drawn and replayed live.
                Export them as Framer Motion presets from the <code className="kbd" style={{ fontSize: 12 }}>motion.framer.js</code> tab above.
              </p>
            </header>
            <MotionLab
              durations={motionDurations}
              easings={motionEasings}
              primary={primary}
              host={host}
              slug={slug}
            />
          </div>
        </section>
      )}

      {/* Component anatomy */}
      {anatomyTsx && (
        <section className="section" style={{ paddingTop: 32 }} id="anatomy">
          <div className="wrap">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 22, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 className="h2 sec-h2">Component <strong>anatomy</strong></h2>
                <p className="lede" style={{ margin: 0 }}>Typed React stubs — variants, slots and props detected from clustered DOM patterns.</p>
              </div>
              <span className="mono faint" style={{ fontSize: 12 }}>{anatomyTsx.length.toLocaleString()} chars · TypeScript</span>
            </header>
            <pre className="mcp-snippet" style={{ maxHeight: 600, overflow: 'auto' }}>{anatomyTsx}</pre>
          </div>
        </section>
      )}

      {/* Icon system */}
      {icons && (
        <section className="section" style={{ paddingTop: 32 }} id="icons">
          <div className="wrap">
            <header style={{ marginBottom: 22 }}>
              <h2 className="h2 sec-h2">Icon <strong>system</strong></h2>
              <p className="lede" style={{ margin: 0 }}>SVG icon census — count, style mix, grid and stroke profile.</p>
            </header>
            <div className="card" style={{ padding: '20px 24px' }}>
              <div className="dx-summary-grid" style={{ marginBottom: 0 }}>
                <div className="dx-num"><div className="dx-num-value">{icons.stats?.count ?? '—'}</div><div className="dx-num-label mono">total icons</div></div>
                <div className="dx-num"><div className="dx-num-value">{icons.stats?.strokeOnly ?? 0}</div><div className="dx-num-label mono">stroke-only</div></div>
                <div className="dx-num"><div className="dx-num-value">{icons.stats?.fillOnly ?? 0}</div><div className="dx-num-label mono">fill-only</div></div>
                <div className="dx-num"><div className="dx-num-value">{icons.stats?.avgStrokeWidth?.toFixed?.(2) ?? '—'}</div><div className="dx-num-label mono">avg stroke</div></div>
                <div className="dx-num"><div className="dx-num-value">{icons.library !== 'unknown' ? icons.library : '—'}</div><div className="dx-num-label mono">library</div></div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Agent prompt — paste anywhere */}
      {agentPromptRaw && (
        <section className="section" style={{ paddingTop: 32 }} id="agent">
          <div className="wrap">
            <header style={{ marginBottom: 22 }}>
              <h2 className="h2 sec-h2">Agent <strong>prompt</strong></h2>
              <p className="lede" style={{ margin: 0 }}>
                One self-contained system prompt with every {host} token, anatomy slot and voice rule. Drop it into any AI agent and it builds in this brand without hallucinating.
              </p>
            </header>
            <CopyAgentPrompt body={agentPromptRaw} host={host} />
          </div>
        </section>
      )}

      {/* MCP / Agent rules */}
      {mcpRaw && (
        <section className="section" style={{ paddingTop: 32 }} id="mcp">
          <div className="wrap">
            <header style={{ marginBottom: 22 }}>
              <h2 className="h2 sec-h2">MCP / Agent <strong>rules</strong></h2>
              <p className="lede" style={{ marginBottom: 16 }}>
                The same payload the stdio MCP server hands to Claude Code, Cursor and Windsurf. Wire it into your editor and the agent
                answers brand-system questions with the actual extraction — not a guess.
              </p>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <a href="/blog/mcp-launch" className="btn btn-sm">How to wire MCP</a>
                <code className="kbd" style={{ fontSize: 12, padding: '6px 10px' }}>npx designlang mcp --url {url}</code>
              </div>
            </header>
            <pre className="mcp-snippet" style={{ maxHeight: 600, overflow: 'auto' }}>{mcpRaw}</pre>
          </div>
        </section>
      )}

      {/* Prompt pack */}
      {(promptV0 || promptLovable || promptCursor || promptClaude || promptRecipeButton || promptRecipeCard) && (
        <section className="section" style={{ paddingTop: 32 }} id="prompts">
          <div className="wrap">
            <header style={{ marginBottom: 22 }}>
              <h2 className="h2 sec-h2">Prompt <strong>pack</strong></h2>
              <p className="lede" style={{ margin: 0 }}>
                Paste-ready prompts pre-loaded with the {host} system. Generators (v0, Lovable, Cursor, Claude Artifacts) and per-component recipes (button, card).
              </p>
            </header>
            <div className="grid-2">
              {[
                ['v0',                promptV0],
                ['Lovable',           promptLovable],
                ['Cursor',            promptCursor],
                ['Claude Artifacts',  promptClaude],
                ['Recipe · Button',   promptRecipeButton],
                ['Recipe · Card',     promptRecipeCard],
              ].filter(([, body]) => body).map(([label, body]) => (
                <div key={label} className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span className="h3" style={{ margin: 0, fontSize: 16 }}>{label}</span>
                    <span className="mono faint" style={{ fontSize: 11 }}>{body.length.toLocaleString()} chars</span>
                  </header>
                  <pre style={{ margin: 0, padding: '12px 14px', background: 'var(--raised)', border: 0, borderRadius: 12, fontFamily: 'var(--ff-mono)', fontSize: 11.5, lineHeight: 1.55, color: 'var(--fg-2)', maxHeight: 360, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{body}</pre>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All downloads */}
      {fileCount > 0 && (
        <section className="section" style={{ paddingTop: 32 }} id="downloads">
          <div className="wrap">
            <header style={{ marginBottom: 22 }}>
              <h2 className="h2 sec-h2">All <strong>artefacts</strong></h2>
              <p className="lede" style={{ margin: 0 }}>
                Every file designlang produced for {host} — {fileCount} in total. Download anything.
              </p>
            </header>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {groups.map((g) => (
                <div key={g} className="gb-dl-group">
                  <div className="gb-dl-group-head">
                    <span className="mono">{GROUP_LABEL[g] || g}</span>
                    <span className="mono faint" style={{ fontSize: 11 }}>{grouped[g].length} {grouped[g].length === 1 ? 'file' : 'files'}</span>
                  </div>
                  <ul className="gb-dl-list">
                    {grouped[g].map((f) => (
                      <li key={f}>
                        <a href={`/gallery/${slug}/${f}`} target="_blank" rel="noreferrer">
                          <span className="mono">{f}</span>
                          <span className="faint">opens in a new tab</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bottom CTA */}
      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band" data-reveal>
            <div>
              <h2>Run designlang on <strong>your own</strong> URL</h2>
              <p>Same {fileCount}-artefact depth as the {host} extraction above. No signup, no API key.</p>
            </div>
            <div className="cta-band-actions">
              <code className="cta-code">npx designlang yoursite.com</code>
              <a href="/" className="btn-pill">
                Try it live
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
