'use client';

// Run a font check and load saved reports. Shared by /fonts and the project's
// Fonts tab.

import { useCallback, useState } from 'react';
import { vaultFetch } from '../../projects/vault-ui';

export default function useFontReport() {
  const [state, setState] = useState({ status: 'idle', report: null, error: null, code: null, saved: null });

  const run = useCallback(async (payload) => {
    setState({ status: 'running', report: null, error: null, code: null, saved: null });
    const res = await vaultFetch('/api/fonts', { method: 'POST', body: JSON.stringify(payload) });
    if (!res.ok) {
      setState({ status: 'error', report: null, error: res.body?.error || 'Something went wrong.', code: res.body?.code || null, saved: null });
      return null;
    }
    setState({ status: 'ready', report: res.body.report, error: null, code: null, saved: res.body.saved || null });
    return res.body;
  }, []);

  const open = useCallback(async (id) => {
    setState({ status: 'opening', report: null, error: null, code: null, saved: id });
    const res = await vaultFetch(`/api/fonts?report=${encodeURIComponent(id)}`);
    if (!res.ok) {
      setState({ status: 'error', report: null, error: res.body?.error || 'Could not open that report.', code: res.body?.code || null, saved: null });
      return;
    }
    setState({ status: 'ready', report: res.body.report, error: null, code: null, saved: id });
  }, []);

  return { ...state, run, open };
}

export function whenText(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch { return ''; }
}
