// Structured JSON logging: one object per line on stdout, which Docker's
// json-file driver rotates (see docker-compose.yml). Every field passes
// through the redactor, so secrets, tokens and e-mail addresses never land in
// a log line even if a caller passes them by mistake.

import { format } from 'node:util';
import { createRedactor } from './redact.js';
import { shared } from './context.js';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

export function createLogger({
  write = (line) => process.stdout.write(`${line}\n`),
  now = () => new Date(),
  base = {},
  level = process.env.LOG_LEVEL || 'info',
  redact = createRedactor(),
} = {}) {
  const min = LEVELS[level] ?? LEVELS.info;

  function emit(lvl, msg, fields) {
    if (LEVELS[lvl] < min) return;
    const rec = { ts: now().toISOString(), level: lvl, msg: redact.scrub(msg), ...base, ...(fields ? redact(fields) : {}) };
    let line;
    try { line = JSON.stringify(rec); } catch { line = JSON.stringify({ ts: rec.ts, level: lvl, msg: rec.msg, note: 'unserialisable fields' }); }
    write(line);
  }

  return {
    debug: (msg, fields) => emit('debug', msg, fields),
    info: (msg, fields) => emit('info', msg, fields),
    warn: (msg, fields) => emit('warn', msg, fields),
    error: (msg, fields) => emit('error', msg, fields),
    child: (extra) => createLogger({ write, now, base: { ...base, ...extra }, level, redact }),
    redact,
  };
}

// Send console.log/info/warn/error through the logger, so the older
// console.log lines in the worker and routes come out as redacted JSON too.
// Returns a function that restores the console.
export function captureConsole(logger, target = console) {
  const original = {};
  for (const [method, level] of [['log', 'info'], ['info', 'info'], ['warn', 'warn'], ['error', 'error'], ['debug', 'debug']]) {
    original[method] = target[method];
    target[method] = (...args) => {
      const err = args.find((a) => a instanceof Error);
      logger[level](format(...args.map((a) => (a instanceof Error ? a.message : a))), err ? { err } : undefined);
    };
  }
  return () => { for (const [m, fn] of Object.entries(original)) target[m] = fn; };
}

export function getLogger() {
  return shared('logger', () => createLogger({ base: { service: process.env.SERVICE_NAME || 'api' } }));
}
