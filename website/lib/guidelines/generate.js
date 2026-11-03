// Writes the AI chapters. The model gets two tools: get_chapter_facts (the
// validated facts for one chapter) and submit_chapter (its blocks, which are
// validated here before they are accepted). Reuses the assistant's streaming
// provider and tool loop.

import { openUpstream, runConversation } from '../assistant/provider.js';
import { CHAPTER_BRIEFS, CHAPTER_TITLES, JOBS, MODEL, SYSTEM_PROMPT } from './config.js';
import { chapterEligible } from './chapters.js';
import { chapterFacts } from './ledger.js';
import { buildAllowed, validateChapter } from './validate.js';

const obj = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false });

export function toolDefs(chapterIds) {
  return [
    {
      name: 'get_chapter_facts',
      description: 'The measured facts you may state in one chapter (id, label, value) and a short brief for it. Call once per chapter.',
      input_schema: obj({ chapter: { type: 'string', enum: chapterIds } }, ['chapter']),
    },
    {
      name: 'submit_chapter',
      description: 'Submit the blocks of one chapter. Values are written as {{fact.id}} markers. Sentences with a value that is not in the data are dropped and reported back.',
      input_schema: obj({
        chapter: { type: 'string', enum: chapterIds },
        blocks: {
          type: 'array',
          items: obj({ kind: { type: 'string', enum: ['lead', 'p', 'rule'] }, text: { type: 'string' } }, ['kind', 'text']),
        },
      }, ['chapter', 'blocks']),
    },
  ];
}

// accepted: { chapterId: blocks }, filled as submissions pass validation.
export function createToolbox(ledger, chapterIds, accepted) {
  const allow = buildAllowed(ledger);
  const ok = (data) => ({ content: JSON.stringify({ source: 'saved design snapshot', data }), isError: false });
  const err = (message) => ({ content: JSON.stringify({ error: message }), isError: true });
  return {
    definitions: toolDefs(chapterIds),
    async run(name, input) {
      const chapter = input?.chapter;
      if (!chapterIds.includes(chapter)) return err('Unknown chapter.');
      if (name === 'get_chapter_facts') {
        return ok({ chapter, title: CHAPTER_TITLES[chapter], brief: CHAPTER_BRIEFS[chapter], facts: chapterFacts(ledger, chapter) });
      }
      if (name === 'submit_chapter') {
        const r = validateChapter(input.blocks, ledger, { chapter, allow });
        const report = r.dropped.map((d) => ({ reason: d.reason, ...(d.sentence && { sentence: String(d.sentence).slice(0, 120) }), ...(d.values && { values: d.values }), ...(d.id && { id: d.id }) })).slice(0, 8);
        if (!r.blocks.length) return err(`Nothing in that chapter could be accepted. ${JSON.stringify(report)}. Use only the facts returned and write values as {{fact.id}} markers.`);
        accepted[chapter] = r.blocks;
        return ok({ accepted: r.blocks.length, dropped: report });
      }
      return err('Unknown tool.');
    },
  };
}

function addUsage(total, u) {
  total.input_tokens += u?.input_tokens || 0;
  total.output_tokens += u?.output_tokens || 0;
}

// One conversation for a group of chapters. Throws on a provider failure.
async function writeJob({ fetchImpl, apiKey, ledger, chapterIds, accepted, usage, signal }) {
  const toolbox = createToolbox(ledger, chapterIds, accepted);
  const names = chapterIds.map((c) => `${c} (${CHAPTER_TITLES[c]})`).join(', ');
  const body = {
    model: MODEL.id,
    max_tokens: MODEL.maxTokens,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    tools: toolbox.definitions,
    messages: [{ role: 'user', content: `Write these chapters: ${names}.` }],
    ...MODEL.request,
  };
  const first = await openUpstream({ fetchImpl, apiKey, body, signal });
  if (!first.ok) { const e = new Error('upstream_failed'); e.upstream = first.kind; throw e; }
  const res = await runConversation({ fetchImpl, apiKey, body, first, toolbox, signal, emit: () => {} });
  addUsage(usage, res.usage);
  return res;
}

// Write the given chapters (default: every chapter with enough facts).
// Returns { written, failed, usage }. A chapter that never got an accepted
// submission is listed in failed. A job is retried once, for its missing
// chapters only.
export async function writeChapters({ fetchImpl, apiKey, ledger, only = null, signal, concurrency = 3 }) {
  const wanted = (only || JOBS.flat()).filter((c) => chapterEligible(ledger, c));
  const jobs = only ? [wanted] : JOBS.map((j) => j.filter((c) => wanted.includes(c))).filter((j) => j.length);
  const accepted = {};
  const usage = { input_tokens: 0, output_tokens: 0 };
  let fatal = null;

  const runJob = async (ids) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const missing = ids.filter((c) => !accepted[c]);
      if (!missing.length) return;
      try {
        await writeJob({ fetchImpl, apiKey, ledger, chapterIds: missing, accepted, usage, signal });
      } catch (err) {
        if (err?.upstream === 'auth' || err?.upstream === 'aborted') { fatal = err; return; }
        // other provider failures: loop once more
      }
    }
  };

  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, jobs.length) }, async () => {
    while (next < jobs.length && !fatal) {
      const job = jobs[next++];
      await runJob(job);
    }
  });
  await Promise.all(workers);

  const written = {};
  for (const c of wanted) if (accepted[c]) written[c] = accepted[c];
  return { written, failed: wanted.filter((c) => !accepted[c]), usage, fatal };
}
