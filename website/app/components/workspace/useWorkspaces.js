'use client';

// The signed-in user's workspaces and which one they are working in. The
// choice is remembered in this browser (a per-viewer convenience, so it can
// come back empty) and shared between components through an event. Everything
// that lists projects, monitors or changelogs asks for the current workspace.

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';
import useAccount from '../account/useAccount';

const KEY = 'designlang:workspace';
const EVENT = 'designlang:workspace-change';

let cache = null; // { list: [...] } once loaded
let inflight = null;

function stored() {
  try { return window.localStorage.getItem(KEY); } catch { return null; }
}

function remember(id) {
  try { window.localStorage.setItem(KEY, id); } catch { /* private window: the choice lasts until reload */ }
}

async function fetchList(force) {
  if (cache && !force) return cache;
  if (!inflight) {
    inflight = apiFetch('/api/workspaces')
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || 'Could not load your workspaces.');
        cache = { list: body.workspaces || [] };
        return cache;
      })
      .finally(() => { inflight = null; });
  }
  return inflight;
}

export function forgetWorkspaces() {
  cache = null;
  window.dispatchEvent(new CustomEvent(EVENT));
}

// The workspace to work in: the remembered one if you still belong to it, else
// your personal workspace (always first in the list).
function pick(list, wanted) {
  return list.find((w) => w.id === wanted) || list[0] || null;
}

export default function useWorkspaces() {
  const { user, loading: accountLoading } = useAccount();
  const [state, setState] = useState({ status: 'idle', list: [], error: null, wanted: null });

  const load = useCallback(async (force = false) => {
    setState((s) => ({ ...s, status: 'loading' }));
    try {
      const { list } = await fetchList(force);
      setState({ status: 'ready', list, error: null, wanted: stored() });
    } catch (err) {
      setState({ status: 'error', list: [], error: err.message, wanted: null });
    }
  }, []);

  useEffect(() => {
    if (accountLoading) return undefined;
    if (!user) { cache = null; setState({ status: 'signed-out', list: [], error: null, wanted: null }); return undefined; }
    load();
    const onChange = () => { if (!cache) load(); else setState((s) => ({ ...s, wanted: stored() })); };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, [user, accountLoading, load]);

  const current = pick(state.list, state.wanted);
  const setCurrent = useCallback((id) => {
    remember(id);
    window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
  }, []);

  return {
    status: state.status,
    workspaces: state.list,
    error: state.error,
    current,
    currentId: current?.id ?? null,
    setCurrent,
    reload: () => load(true),
  };
}

// For code that only needs the id to put in a request. undefined while still
// loading (do not fetch yet); null when there is no workspace API to ask (a
// build without accounts, or an older server): fetch without it.
export function useCurrentWorkspaceId() {
  const { status, currentId } = useWorkspaces();
  if (status === 'idle' || status === 'loading') return undefined;
  return currentId;
}
