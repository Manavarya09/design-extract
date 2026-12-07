'use client';

// /api/dashboard for the workspace you are working in, shared by the top bar
// (credits and allowances), the sidebar (plan, recent projects) and the
// overview. Every page load is a full navigation, so the answer is kept in
// sessionStorage for a short while and the top bar does not re-ask on each
// click. The overview passes { fresh: true } to always read it new.

import { useCallback, useEffect, useState } from 'react';
import useAccount from '../account/useAccount';
import { useCurrentWorkspaceId } from '../workspace/useWorkspaces';
import { vaultFetch } from '../../projects/vault-ui';
import { LIVE_API } from '../../../lib/api.js';

const TTL_MS = 120_000;
const KEY = 'designlang:summary';
const EVENT = 'designlang:summary';
const inflight = new Map();

function cached(ws) {
  try {
    const hit = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (hit && hit.ws === (ws || '') && Date.now() - hit.at < TTL_MS) return hit.data;
  } catch { /* storage blocked: ask again */ }
  return null;
}

function remember(ws, data) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ws: ws || '', at: Date.now(), data })); } catch { /* fine */ }
}

async function load(ws) {
  const path = `/api/dashboard${ws ? `?workspace=${encodeURIComponent(ws)}` : ''}`;
  if (!inflight.has(path)) {
    inflight.set(path, vaultFetch(path).finally(() => inflight.delete(path)));
  }
  return inflight.get(path);
}

export function forgetSummary() {
  try { sessionStorage.removeItem(KEY); } catch { /* fine */ }
}

// { status: 'signed-out' | 'loading' | 'ready' | 'error' | 'off', data, error, code, refetch }
export default function useAppSummary({ fresh = false } = {}) {
  const { enabled, loading, user } = useAccount();
  const ws = useCurrentWorkspaceId();
  const [state, setState] = useState({ status: 'loading', data: null, error: null, code: null });

  const fetchNow = useCallback(async (force) => {
    if (ws === undefined) return;
    const hit = !force && cached(ws);
    if (hit) { setState({ status: 'ready', data: hit, error: null, code: null }); return; }
    const res = await load(ws);
    if (res.ok) {
      remember(ws, res.body);
      setState({ status: 'ready', data: res.body, error: null, code: null });
      window.dispatchEvent(new CustomEvent(EVENT, { detail: res.body }));
    } else {
      setState({ status: 'error', data: null, error: res.body?.error || 'Could not load your overview.', code: res.body?.code || null });
    }
  }, [ws]);

  useEffect(() => {
    if (!enabled && !loading) { setState({ status: 'off', data: null, error: null, code: null }); return undefined; }
    if (loading) return undefined;
    if (!user) { setState({ status: 'signed-out', data: null, error: null, code: null }); return undefined; }
    if (!LIVE_API) { setState({ status: 'off', data: null, error: null, code: null }); return undefined; }
    fetchNow(fresh);
    // Another component read it fresh: take that answer too.
    const onFresh = (e) => setState({ status: 'ready', data: e.detail, error: null, code: null });
    window.addEventListener(EVENT, onFresh);
    return () => window.removeEventListener(EVENT, onFresh);
  }, [enabled, loading, user, fresh, fetchNow]);

  return { ...state, refetch: () => fetchNow(true) };
}
