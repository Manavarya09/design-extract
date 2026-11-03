// What the service-role Supabase client gets from the ops layer:
//   - a fetch with timeouts and jittered retries (retry.js);
//   - rpc() instrumented so credit claims are tracked per request/job. A claim
//     adds its run id to the current context; a release removes it. On forced
//     shutdown the ids still on an unfinished job are refunded.
//   - metrics on credit burn and remote errors.

import { currentContext } from './context.js';
import { getMetrics } from './metrics.js';
import { resilientFetch } from './retry.js';

export function supabaseClientOptions() {
  return {
    global: {
      fetch: resilientFetch(undefined, {
        onRetry: ({ attempt, delay, status, err, method }) => {
          getMetrics().inc('supabase_retries_total', { method });
          console.warn(`[supabase] retry ${attempt} in ${delay} ms`, status ? `status ${status}` : String(err?.cause?.code || err?.message || err));
        },
      }),
    },
  };
}

export function observeRpc(fn, args, result) {
  const m = getMetrics();
  if (result?.error) m.inc('supabase_rpc_errors_total', { fn });
  if (fn === 'claim_credits') {
    const data = result?.data;
    const ctx = currentContext();
    if (ctx && args?.p_url) { try { ctx.host = new URL(args.p_url).hostname; } catch { /* not a URL */ } }
    if ((data?.billed === 'free' || data?.billed === 'paid') && data.run_id != null) {
      m.incWindowed('credits_claimed_total', { billed: data.billed, tool: String(args?.p_tool || 'unknown') }, Number(args?.p_units) || 1);
      ctx?.claims?.add(data.run_id);
    } else if (data?.billed) {
      m.inc('claims_refused_total', { reason: String(data.billed) });
    }
  } else if (fn === 'release_credits') {
    m.incWindowed('credits_refunded_total', {});
    currentContext()?.claims?.delete(args?.p_run_id);
  }
}

// Wraps client.rpc so awaiting its result also records it. Chaining
// (.single(), .select()) still works because the builder is returned as is.
export function instrumentClient(client) {
  const rpc = client.rpc.bind(client);
  client.rpc = (fn, args, opts) => {
    const builder = rpc(fn, args, opts);
    const then = builder.then.bind(builder);
    builder.then = (onOk, onErr) => then((result) => {
      try { observeRpc(fn, args, result); } catch { /* never break a call for metrics */ }
      return onOk ? onOk(result) : result;
    }, onErr);
    return builder;
  };
  return client;
}
