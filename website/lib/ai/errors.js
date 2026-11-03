// One error type for every provider failure. `kind` is what callers branch on:
// 'auth' (key rejected), 'quota' (account out of credit), 'rate' (provider 429),
// 'overloaded', 'bad_request', 'aborted', 'error', and, from the high-level
// calls, 'refusal', 'truncated' and 'bad_output'. `upstream` mirrors `kind`
// for older callers.

export class AIError extends Error {
  constructor(kind, message, extra = {}) {
    super(message || kind);
    this.name = 'AIError';
    this.kind = kind;
    this.upstream = kind;
    Object.assign(this, extra);
  }
}

export function kindForStatus(status, code) {
  if (code === 'insufficient_quota') return 'quota';
  if (status === 401 || status === 403) return 'auth';
  if (status === 429) return 'rate';
  if (status === 529 || status === 503) return 'overloaded';
  if (status === 400 || status === 413 || status === 422) return 'bad_request';
  return 'error';
}

// Any thrown value (OpenAI SDK error, fetch failure, abort) as an AIError.
export function toAIError(err) {
  if (err instanceof AIError) return err;
  if (err?.name === 'AbortError' || err?.name === 'APIUserAbortError') return new AIError('aborted', 'aborted', { status: 499 });
  const status = Number(err?.status) || 0;
  return new AIError(kindForStatus(status, err?.code || err?.error?.code), 'The AI provider request failed.', { status });
}
