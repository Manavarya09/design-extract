// Robustness runs on the server disk at DATA_DIR/robustness/<projectId>/<runId>/:
// the result (gzipped JSON), a small summary for the history list, and the
// screenshots and colour-vision simulations. They are served through
// /api/vault/projects/:id/robustness after a workspace check, never straight
// from the web server. A project keeps its last ROBUSTNESS_MAX_RUNS runs for
// ROBUSTNESS_TTL_DAYS days; both limits are applied whenever a run is stored,
// and sweepRobustness does the same sweep across every project. Without
// DATA_DIR (local dev) nothing is stored and the page shows what the run
// returned, without pictures.

import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { dirname, join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { ROBUSTNESS_MAX_RUNS, ROBUSTNESS_TTL_DAYS, isRunId, summarizeRun } from '../robustness.js';
import { filesEnabled, isUuid } from './files.js';

const DAY = 24 * 3600 * 1000;
const RESULT = 'result.json.gz';
const SUMMARY = 'summary.json';
// Only these names are ever read back: a folder, then a plain file name.
// Condition ids are camelCase (forcedColors.jpg), so upper case is allowed.
const SAFE_FILE = /^(shots|cvd)\/[A-Za-z0-9][A-Za-z0-9._-]*\.(jpg|png)$/;
const TYPES = { jpg: 'image/jpeg', png: 'image/png' };

export function isSafeRobustnessFile(name) {
  return typeof name === 'string' && SAFE_FILE.test(name) && !name.includes('..');
}

export function robustnessContentType(name) {
  return TYPES[String(name).split('.').pop()] || 'application/octet-stream';
}

/** 20261103T101500Z-ab12cd: sorts by time, and unique within a second. */
export function newRunId(now = Date.now(), rand = randomBytes(3).toString('hex')) {
  const d = new Date(now).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return `${d}-${rand}`;
}

function root() { return join(process.env.DATA_DIR, 'robustness'); }

function projectDir(projectId) {
  if (!isUuid(projectId)) throw new Error('bad project id');
  return join(root(), projectId.toLowerCase());
}

function runDir(projectId, runId) {
  if (!isRunId(runId)) throw new Error('bad run id');
  return join(projectDir(projectId), runId);
}

// Every stored file path a result names.
export function resultFiles(result) {
  const out = new Set();
  if (result?.baseline?.shot) out.add(result.baseline.shot);
  for (const c of result?.conditions || []) if (c.shot) out.add(c.shot);
  for (const f of Object.values(result?.cvd?.files || {})) if (f) out.add(f);
  return [...out].filter(isSafeRobustnessFile);
}

async function exists(path) {
  try { await stat(path); return true; } catch { return false; }
}

async function runIds(projectId) {
  const names = await readdir(projectDir(projectId)).catch(() => []);
  return names.filter(isRunId).sort().reverse(); // newest first
}

/** Drop runs past the cap or past their time. Returns how many went. */
export async function pruneProject(projectId, { now = Date.now(), maxRuns = ROBUSTNESS_MAX_RUNS, ttlDays = ROBUSTNESS_TTL_DAYS } = {}) {
  if (!filesEnabled()) return 0;
  let removed = 0;
  const ids = await runIds(projectId);
  for (let i = 0; i < ids.length; i++) {
    const st = await stat(join(runDir(projectId, ids[i]), RESULT)).catch(() => null);
    const expired = !st || now - st.mtimeMs > ttlDays * DAY;
    if (i >= maxRuns || expired) {
      await rm(runDir(projectId, ids[i]), { recursive: true, force: true });
      removed++;
    }
  }
  return removed;
}

/**
 * Move a finished run's files into the project's folder. `srcDir` is the temp
 * folder the engine wrote into. Returns { stored, runId, files }.
 */
export async function storeRobustness(projectId, { srcDir, result, now = Date.now(), runId = newRunId(now) }) {
  if (!filesEnabled()) return { stored: false, runId, files: 0 };
  const dir = runDir(projectId, runId);
  await mkdir(dir, { recursive: true });
  let files = 0;
  for (const name of resultFiles(result)) {
    try {
      const dest = join(dir, name);
      await mkdir(dirname(dest), { recursive: true });
      await copyFile(join(srcDir, name), dest);
      files++;
    } catch { /* a missing file shows as unavailable */ }
  }
  await writeFile(join(dir, SUMMARY), JSON.stringify(summarizeRun(result, runId)));
  await writeFile(join(dir, RESULT), gzipSync(JSON.stringify(result)));
  await pruneProject(projectId, { now });
  return { stored: true, runId, files };
}

/** Summaries of a project's runs, newest first. */
export async function listRobustnessRuns(projectId) {
  if (!filesEnabled()) return [];
  const out = [];
  for (const id of await runIds(projectId)) {
    try {
      out.push(JSON.parse(await readFile(join(runDir(projectId, id), SUMMARY), 'utf8')));
    } catch { /* half-written run: skip */ }
  }
  return out;
}

/** { result, available } for a run (available: file -> bool), or null. */
export async function readRobustnessRun(projectId, runId) {
  if (!filesEnabled() || !isRunId(runId)) return null;
  let result;
  try {
    result = JSON.parse(gunzipSync(await readFile(join(runDir(projectId, runId), RESULT))).toString('utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
  const available = {};
  for (const name of resultFiles(result)) available[name] = await exists(join(runDir(projectId, runId), name));
  return { result, available };
}

/** { buffer, type } for a file a result names, or null when it is gone. */
export async function readRobustnessFile(projectId, runId, name) {
  if (!filesEnabled() || !isRunId(runId) || !isSafeRobustnessFile(name)) return null;
  try {
    return { buffer: await readFile(join(runDir(projectId, runId), name)), type: robustnessContentType(name) };
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/** Apply the run cap and the time limit to every project. Returns { runs }. */
export async function sweepRobustness(dataDir, { now = Date.now(), maxRuns = ROBUSTNESS_MAX_RUNS, ttlDays = ROBUSTNESS_TTL_DAYS } = {}) {
  const out = { runs: 0 };
  if (!dataDir) return out;
  const prev = process.env.DATA_DIR;
  process.env.DATA_DIR = dataDir;
  try {
    for (const name of await readdir(join(dataDir, 'robustness')).catch(() => [])) {
      if (!isUuid(name)) continue;
      out.runs += await pruneProject(name, { now, maxRuns, ttlDays });
    }
  } finally {
    if (prev === undefined) delete process.env.DATA_DIR; else process.env.DATA_DIR = prev;
  }
  return out;
}
