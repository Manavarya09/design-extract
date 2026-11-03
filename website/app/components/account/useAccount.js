'use client';

// The signed-in user and their profile row (plan, free run, subscription).
// enabled is false when the site is built without Supabase.

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase-browser.js';

export function hasPaidAccess(profile) {
  if (!profile) return false;
  if (profile.subscription_status === 'active') return true;
  return profile.subscription_status === 'cancelled'
    && !!profile.current_period_end
    && new Date(profile.current_period_end) > new Date();
}

export default function useAccount() {
  const [state, setState] = useState({ enabled: false, loading: true, user: null, profile: null });

  const load = useCallback(async (session) => {
    const sb = supabase();
    const user = session?.user || null;
    if (!sb || !user) {
      setState({ enabled: !!sb, loading: false, user: null, profile: null });
      return;
    }
    const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    setState({ enabled: true, loading: false, user, profile: data || null });
  }, []);

  useEffect(() => {
    const sb = supabase();
    if (!sb) {
      setState({ enabled: false, loading: false, user: null, profile: null });
      return undefined;
    }
    sb.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => { load(session); });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const refresh = useCallback(async () => {
    const { data } = await supabase().auth.getSession();
    await load(data.session);
  }, [load]);

  return { ...state, paid: hasPaidAccess(state.profile), refresh };
}
