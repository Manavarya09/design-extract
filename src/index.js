import { crawlPage } from './crawler.js';
import { extractColors } from './extractors/colors.js';
import { extractTypography } from './extractors/typography.js';
import { extractSpacing } from './extractors/spacing.js';
import { extractShadows } from './extractors/shadows.js';
import { extractBorders } from './extractors/borders.js';
import { extractVariables } from './extractors/variables.js';
import { extractBreakpoints } from './extractors/breakpoints.js';
import { extractAnimations } from './extractors/animations.js';
import { extractComponents } from './extractors/components.js';
import { extractAccessibility } from './extractors/accessibility.js';
import { extractLayout } from './extractors/layout.js';
import { scoreDesignSystem } from './extractors/scoring.js';
import { extractGradients } from './extractors/gradients.js';
import { extractSurface } from './extractors/surface.js';
import { extractZIndex } from './extractors/zindex.js';
import { extractIcons } from './extractors/icons.js';
import { extractFonts } from './extractors/fonts.js';
import { extractImageStyles } from './extractors/images.js';
import { extractStackFingerprint } from './extractors/stack-fingerprint.js';
import { extractCssHealth } from './extractors/css-health.js';
import { remediateFailingPairs } from './extractors/a11y-remediation.js';
import { extractSemanticRegions } from './extractors/semantic-regions.js';
import { clusterComponents } from './extractors/component-clusters.js';
import { extractModernCss } from './extractors/modern-css.js';
import { extractWideGamut } from './extractors/wide-gamut.js';
import { extractTokenSources } from './extractors/token-sources.js';
import { extractInteractionStates } from './extractors/interaction-states.js';
import { extractMotion } from './extractors/motion.js';
import { processRuntimeMotion } from './extractors/motion-runtime.js';
import { detectChoreography } from './extractors/motion-choreography.js';
import { extractComponentAnatomy } from './extractors/component-anatomy.js';
import { extractVoice } from './extractors/voice.js';
import { extractPageIntent } from './extractors/page-intent.js';
import { extractSectionRoles } from './extractors/section-roles.js';
import { extractComponentLibrary } from './extractors/component-library.js';
import { extractMaterialLanguage } from './extractors/material-language.js';
import { extractImageryStyle } from './extractors/imagery-style.js';
import { extractSeo } from './extractors/seo.js';
import { extractIconSystem } from './extractors/icon-system.js';
import { extractBackgroundPatterns } from './extractors/background-patterns.js';
import { extractStackIntel } from './extractors/stack-intel.js';
import { extractStackXray } from './stack-xray/index.js';
import { extractFormStates } from './extractors/form-states.js';
import { formatDtcgTokens } from './formatters/dtcg-tokens.js';
import { mergeDarkColors } from './extractors/dark-mode-pair.js';
import { extractBrandAssets } from './extractors/brand-assets.js';
import { extractSemanticVars } from './extractors/semantic-vars.js';
import { analyzeResponsive } from './extractors/responsive-tokens.js';
import { extractBorderSystem } from './extractors/border-system.js';
import { extractButtonVariants } from './extractors/button-variants.js';
import { summarizeStates } from './extractors/state-probe.js';

function safeExtract(fn, ...args) {
  try { return fn(...args); } catch { return null; }
}

export async function extractDesignLanguage(url, options = {}) {
  const rawData = await crawlPage(url, {
    ...options,
    ignore: options.ignore,
    deepInteract: options.deepInteract,
  });
  const styles = rawData.light.computedStyles;
  const warnings = [];
  const brandAssets = safeExtract(extractBrandAssets, rawData.light, { baseUrl: rawData.url }) || { found: false, colorHints: [] };

  const design = {
    meta: {
      url: rawData.url,
      title: rawData.title,
      ...(Number.isInteger(rawData.status) ? { status: rawData.status } : {}),
      timestamp: new Date().toISOString(),
      elementCount: styles.length,
      pagesAnalyzed: rawData.pagesAnalyzed || 1,
    },
    colors: safeExtract(extractColors, styles, { cssVariables: rawData.light.cssVariables, brandHints: brandAssets.colorHints }) || { primary: null, secondary: null, accent: null, neutrals: [], backgrounds: [], text: [], gradients: [], all: [] },
    typography: safeExtract(extractTypography, styles, { fluidValues: rawData.light.fluidValues || [], viewportWidth: rawData.light.viewport?.width }) || { families: [], scale: [] },
    spacing: safeExtract(extractSpacing, styles) || { scale: [], base: null },
    shadows: safeExtract(extractShadows, styles) || { values: [] },
    borders: safeExtract(extractBorders, styles) || { radii: [] },
    variables: safeExtract(extractVariables, rawData.light.cssVariables) || {},
    breakpoints: safeExtract(extractBreakpoints, rawData.light.mediaQueries) || [],
    animations: safeExtract(extractAnimations, styles, rawData.light.keyframes) || { transitions: [], keyframes: [] },
    components: safeExtract(extractComponents, styles) || {},
    accessibility: safeExtract(extractAccessibility, styles) || { score: 0, failCount: 0 },
    layout: safeExtract(extractLayout, styles, { fluidValues: rawData.light.fluidValues || [], viewportWidth: rawData.light.viewport?.width }) || { gridCount: 0, flexCount: 0 },
    gradients: safeExtract(extractGradients, styles) || { count: 0 },
    surface: safeExtract(extractSurface, styles) || { accents: [], accentCount: 0, centredTextShare: null },
    slopSignals: rawData.light.slopSignals || null,
    zIndex: safeExtract(extractZIndex, styles) || { allValues: [], issues: [] },
    icons: rawData.light.icons ? (safeExtract(extractIcons, rawData.light.icons) || { icons: [], count: 0 }) : { icons: [], count: 0 },
    fonts: rawData.light.fontData ? (safeExtract(extractFonts, rawData.light.fontData) || { fonts: [], systemFonts: [] }) : { fonts: [], systemFonts: [] },
    images: rawData.light.images ? (safeExtract(extractImageStyles, rawData.light.images) || { patterns: [], aspectRatios: [] }) : { patterns: [], aspectRatios: [] },
    componentScreenshots: rawData.componentScreenshots || {},
    stack: safeExtract(extractStackFingerprint, rawData.light.stack) || { framework: 'unknown', css: { layer: 'unknown', tailwind: null }, analytics: [], detectedFrom: { globalCount: 0, scriptCount: 0, classSampleSize: 0 } },
    cssHealth: safeExtract(extractCssHealth, rawData.light.cssCoverage) || null,
    regions: safeExtract(extractSemanticRegions, rawData.light.sections) || [],
    componentClusters: safeExtract(clusterComponents, rawData.light.componentCandidates) || [],
    modernCss: safeExtract(extractModernCss, rawData) || { pseudoElements: { count: 0, samples: [] }, variableFonts: { count: 0, axes: [] }, openTypeFeatures: [], textWrap: { wrap: [], decorationStyle: [], decorationThickness: [], underlineOffset: [] }, containerQueries: { count: 0, rules: [] }, envUsage: [] },
    wideGamut: safeExtract(extractWideGamut, rawData.light.modernColors || []) || { oklch: { count: 0, samples: [] }, oklab: { count: 0, samples: [] }, colorMix: { count: 0, samples: [] }, lightDark: { count: 0, samples: [] }, displayP3: { count: 0, samples: [] }, rec2020: { count: 0, samples: [] }, totalCount: 0 },
    tokenSources: [],
    interactionStates: safeExtract(extractInteractionStates, rawData.interactState || rawData.light.interactState) || { scrollSettled: false, menusOpened: 0, hover: { sampled: 0, changed: 0, deltas: [] }, accordionsOpened: 0, modals: [] },
    motion: safeExtract(extractMotion, styles, rawData.light.keyframes) || { durations: [], easings: [], springs: [], keyframes: [], scrollLinked: { present: false, signals: [] }, stats: {}, feel: 'unknown' },
    componentAnatomy: safeExtract(extractComponentAnatomy, rawData.light.componentCandidates) || [],
    voice: safeExtract(extractVoice, { componentCandidates: rawData.light.componentCandidates, sections: rawData.light.sections }) || { tone: 'neutral', ctaVerbs: [], buttonPatterns: [], sampleHeadings: [] },
    brandAssets,
    score: null,
  };

  // Track which extractors failed
  const extractorChecks = [
    ['colors', design.colors], ['typography', design.typography], ['spacing', design.spacing],
    ['shadows', design.shadows], ['borders', design.borders], ['variables', design.variables],
    ['breakpoints', design.breakpoints], ['animations', design.animations], ['components', design.components],
    ['accessibility', design.accessibility], ['layout', design.layout], ['gradients', design.gradients],
    ['zIndex', design.zIndex],
  ];
  for (const [name, result] of extractorChecks) {
    if (result === null) warnings.push(`${name} extractor failed`);
  }
  design.warnings = warnings;

  // Motion v3: fold runtime capture (opt-in --motion-runtime) into the motion
  // model — real per-trigger animations, choreography, and scroll recipes.
  if (rawData.light.motionRuntime) {
    const runtime = safeExtract(processRuntimeMotion, rawData.light.motionRuntime);
    if (runtime) {
      runtime.choreography = safeExtract(detectChoreography, runtime.observations) || [];
      design.motion.runtime = runtime;
    }
  }

  if (rawData.dark) {
    const darkColors = safeExtract(extractColors, rawData.dark.computedStyles, { cssVariables: rawData.dark.cssVariables }) || { primary: null, secondary: null, accent: null, neutrals: [], backgrounds: [], text: [], gradients: [], all: [] };
    design.darkMode = {
      // Issue #110: fold the prefers-color-scheme media pass into the dark
      // colours so sites that ship dark mode only via @media still yield a set.
      colors: mergeDarkColors(darkColors, rawData.dark.mediaColors || null),
      variables: safeExtract(extractVariables, rawData.dark.cssVariables) || {},
    };
  }

  // A11y remediation: derive failing pairs from accessibility extractor output
  // and propose palette colors that pass the matching WCAG rule.
  try {
    const a11y = design.accessibility || {};
    const palette = (design.colors?.all || []).map(c => c.hex).filter(Boolean);
    const failingPairs = (a11y.pairs || [])
      .filter(p => p.level === 'FAIL')
      .map(p => ({
        fg: p.foreground,
        bg: p.background,
        ratio: p.ratio,
        rule: p.isLargeText ? 'AA-large' : 'AA-normal',
      }));
    design.accessibility = {
      ...a11y,
      failingPairs,
      remediation: remediateFailingPairs(failingPairs, palette),
    };
  } catch { /* non-fatal */ }

  design.tokenSources = safeExtract(extractTokenSources, design, styles) || [];

  // Extraction-depth additions (all additive).
  design.semanticVars = safeExtract(extractSemanticVars, rawData.light.cssVariables || {}, { dark: rawData.dark?.cssVariables }) || { roles: {}, scalars: {}, unmapped: [], coverage: { roles: 0 } };
  design.responsiveTokens = safeExtract(analyzeResponsive, rawData.light.mediaQueries || []) || { strategy: 'none', breakpoints: [], ladder: [], features: {} };
  design.controlStates = rawData.light.stateProbe ? (safeExtract(summarizeStates, rawData.light.stateProbe) || null) : null;
  design.buttonVariants = safeExtract(extractButtonVariants, styles, { primaryHex: design.colors?.primary?.hex, states: design.controlStates }) || null;
  design.borderSystem = safeExtract(extractBorderSystem, styles, { states: design.controlStates }) || null;
  if (rawData.light.consentDismissed) design.meta.consentDismissed = rawData.light.consentDismissed;

  // v10: page intent, section roles, component library, material language,
  // imagery style. All additive — no existing field is modified.
  design.pageIntent = safeExtract(extractPageIntent, rawData, { url: rawData.url, title: rawData.title }) || { type: 'unknown', confidence: 0, signals: [] };
  design.sectionRoles = safeExtract(extractSectionRoles, rawData.light?.sections || [], design.regions, design.pageIntent) || { sections: [], counts: {}, readingOrder: [] };
  design.componentLibrary = safeExtract(extractComponentLibrary, rawData.light?.stack || {}) || { library: 'unknown', confidence: 0, evidence: [], alternates: [] };
  design.materialLanguage = safeExtract(extractMaterialLanguage, design) || { label: 'flat', confidence: 0, signals: [], metrics: {} };
  design.imageryStyle = safeExtract(extractImageryStyle, rawData.light?.images || []) || { label: 'none', confidence: 0, counts: {}, signals: [] };
  design.seo = safeExtract(extractSeo, rawData) || { openGraph: {}, twitter: {}, structuredData: [], score: {} };
  design.iconSystem = safeExtract(extractIconSystem, rawData.light?.icons || []) || { library: 'unknown', confidence: 0, stats: {}, signals: [], icons: [] };
  design.backgroundPatterns = safeExtract(extractBackgroundPatterns, rawData) || { labels: ['plain'], counts: {}, gradientTotals: {}, samples: [] };
  design.stackIntel = safeExtract(extractStackIntel, rawData.light?.stack || {}) || { cms: [], analytics: [], experimentation: [] };
  design.stackXray = safeExtract(extractStackXray, rawData.light || {}) || null;   // deep stack: versions, confidence, evidence
  design.formStates = safeExtract(extractFormStates, rawData, design) || { flags: [], forms: { count: 0, families: [] }, modals: [], toastLibraries: [] };
  // Stash raw crawler output so downstream orchestration (multipage, smart)
  // can rebuild the digest without re-crawling.
  design._raw = rawData;

  // Per-route token extraction (Tier 2 multi-page reconciliation).
  if (Array.isArray(rawData.routes) && rawData.routes.length > 0) {
    design.routes = rawData.routes.map(r => {
      const rStyles = r.computedStylesSample || [];
      const rDesign = {
        meta: { url: r.url },
        colors: safeExtract(extractColors, rStyles) || { all: [], neutrals: [], backgrounds: [], text: [], gradients: [] },
        typography: safeExtract(extractTypography, rStyles) || { families: [], scale: [] },
        spacing: safeExtract(extractSpacing, rStyles) || { scale: [], base: null },
        shadows: safeExtract(extractShadows, rStyles) || { values: [] },
        borders: safeExtract(extractBorders, rStyles) || { radii: [] },
      };
      const tokens = safeExtract(formatDtcgTokens, rDesign) || { primitive: {}, semantic: {} };
      return { url: r.url, path: r.path, tokens };
    });
  }

  design.score = safeExtract(scoreDesignSystem, design);
  if (design.score === null) warnings.push('scoring failed');

  // Hosted capture (options.viewportScreenshot): WebP buffer on design.meta.viewportShot.
  // Non-enumerable on purpose, so JSON.stringify (the URL cache, design.json
  // exports) never serialises the buffer into a giant array.
  if (rawData.viewportShot) {
    Object.defineProperty(design.meta, 'viewportShot', {
      value: rawData.viewportShot, enumerable: false, writable: true, configurable: true,
    });
  }

  // Opt-in deep captures (responsive widths, interaction capture). Imported only
  // when asked for, so the default path is unchanged. See src/deep/index.js.
  if (options.deepResponsive || options.deepInteractions) {
    const { runDeepCapture } = await import('./deep/index.js');
    design.deep = await runDeepCapture(rawData.url, {
      responsive: !!options.deepResponsive,
      interactions: !!options.deepInteractions,
      outDir: options.deepOutDir || options.outDir || undefined,
      executablePath: options.executablePath, browserArgs: options.browserArgs, channel: options.channel,
      wsEndpoint: options.wsEndpoint, requestGuard: options.requestGuard, egressProxy: options.egressProxy,
      headers: options.headers, cookies: options.cookies, insecure: options.insecure, userAgent: options.userAgent,
    });
  }

  return design;
}

export { crawlPage } from './crawler.js';
export { formatTokens } from './formatters/tokens.js';
export { formatDtcgTokens } from './formatters/dtcg-tokens.js';
export { formatMarkdown } from './formatters/markdown.js';
export { formatTailwind } from './formatters/tailwind.js';
export { formatCssVars } from './formatters/css-vars.js';
export { formatPreview } from './formatters/preview.js';
export { formatFigma } from './formatters/figma.js';
export { formatReactTheme, formatShadcnTheme } from './formatters/theme.js';
export { formatWordPress } from './formatters/wordpress.js';
export { formatVueTheme } from './formatters/vue-theme.js';
export { formatSvelteTheme } from './formatters/svelte-theme.js';
export { diffDesigns, formatDiffMarkdown, formatDiffHtml } from './diff.js';
export { saveSnapshot, getHistory, formatHistoryMarkdown } from './history.js';
export { captureResponsive } from './extractors/responsive.js';
export { captureInteractions } from './extractors/interactions.js';
export { syncDesign } from './sync.js';
export { compareBrands, formatBrandMatrix, formatBrandMatrixHtml } from './multibrand.js';
export { generateClone } from './clone.js';
export { scoreDesignSystem } from './extractors/scoring.js';
export { watchSite } from './watch.js';
export { diffDarkMode } from './darkdiff.js';
export { applyDesign } from './apply.js';
export { loadConfig, mergeConfig } from './config.js';
export { extractMotion } from './extractors/motion.js';
export { formatMotionTokens } from './formatters/motion-tokens.js';
export { extractComponentAnatomy, formatAnatomyStubs } from './extractors/component-anatomy.js';
export { extractVoice } from './extractors/voice.js';
export { lintTokens } from './lint.js';
export { checkDrift, formatDriftMarkdown } from './drift.js';
export { visualDiff, formatVisualDiffHtml } from './visual-diff.js';
// v10
export { extractPageIntent } from './extractors/page-intent.js';
export { extractSectionRoles } from './extractors/section-roles.js';
export { extractComponentLibrary } from './extractors/component-library.js';
export { extractMaterialLanguage } from './extractors/material-language.js';
export { extractImageryStyle } from './extractors/imagery-style.js';
export { extractLogo } from './extractors/logo.js';
export { captureComponentScreenshotsV10 } from './extractors/component-screenshots.js';
export { pairDarkMode } from './extractors/dark-mode-pair.js';
export { captureResponsiveScreenshots } from './extractors/responsive-screenshots.js';
export { captureCoreWebVitals, extractFontLoading } from './extractors/perf.js';
export { extractSeo } from './extractors/seo.js';
export { extractIconSystem } from './extractors/icon-system.js';
export { extractBackgroundPatterns } from './extractors/background-patterns.js';
export { extractStackIntel } from './extractors/stack-intel.js';
export { detectStack, basicList as stackBasicList } from './stack-xray/index.js';
export { extractFormStates } from './extractors/form-states.js';
export { refineWithSmart } from './classifiers/smart.js';
export { crawlCanonicalPages, computeCrossPageConsistency, discoverCanonicalPages } from './multipage.js';
export { buildPromptPack, formatV0Prompt, formatLovablePrompt, formatCursorPrompt, formatClaudeArtifactPrompt } from './formatters/prompt-pack.js';
