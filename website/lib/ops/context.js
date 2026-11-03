// Process-wide singletons and per-request context for the ops modules.
//
// The API runs as a custom server (server/api-server.mjs) around Next, and the
// route code Next bundles can end up with its own copy of a module. State that
// must be one-per-process (metrics, the in-flight registry, the browser pool,
// circuit breakers) therefore lives on globalThis behind shared(), and every
// copy of a module sees the same instance.

import { AsyncLocalStorage } from 'node:async_hooks';

const KEY = Symbol.for('designlang.ops.shared');

export function shared(name, factory) {
  const store = (globalThis[KEY] ||= new Map());
  if (!store.has(name)) store.set(name, factory());
  return store.get(name);
}

// Test-only: forget every singleton.
export function _resetShared() {
  delete globalThis[KEY];
}

const als = () => shared('als', () => new AsyncLocalStorage());

// A request (or a worker job) context: { reqId, route, userHash, host, claims: Set<runId> }.
export function currentContext() {
  return als().getStore() || null;
}

export function runWithContext(ctx, fn) {
  return als().run(ctx, fn);
}
