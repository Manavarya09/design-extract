import { SITE_URL } from './seo-config.js';
import { PRIVATE_PREFIXES } from '../lib/seo/routes.js';

export const dynamic = 'force-static';

// Search engines and AI crawlers may read every public page: the docs, guides
// and design-system pages are written to be quoted. Private, app, account,
// admin and share routes are closed to all of them (those pages also carry
// noindex). /_next/ stays open: blocking it hides the CSS and JS that
// crawlers need to render pages.
export const AI_BOTS = [
  'GPTBot',             // OpenAI training
  'OAI-SearchBot',      // ChatGPT search
  'ChatGPT-User',       // ChatGPT fetching a page for a user
  'ClaudeBot',          // Anthropic training
  'Claude-SearchBot',   // Claude search
  'Claude-User',        // Claude fetching a page for a user
  'PerplexityBot',      // Perplexity search
  'Perplexity-User',    // Perplexity fetching a page for a user
  'Google-Extended',    // Gemini training and grounding (AI Overviews follow Googlebot)
  'Applebot-Extended',  // Apple Intelligence
  'Amazonbot',          // Amazon
  'meta-externalagent', // Meta AI
  'DuckAssistBot',      // DuckDuckGo AI answers
  'MistralAI-User',     // Mistral Le Chat
  'cohere-ai',          // Cohere
  'CCBot',              // Common Crawl, used by many open models
];

export default function robots() {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE_PREFIXES },
      // Named groups: some crawlers only read the group that names them.
      { userAgent: AI_BOTS, allow: '/', disallow: PRIVATE_PREFIXES },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
