// Wraps a ReadableStream controller so a client that disconnects mid-run
// doesn't turn into an error. enqueue() and close() become no-ops once the
// stream is cancelled (or the controller throws), the work keeps running to
// its end, and the caller releases its browser slot only when that work is
// done. `cancelled` says whether the client went away.
export function guardController(controller) {
  const state = {
    cancelled: false,
    enqueue(chunk) {
      if (state.cancelled) return;
      try { controller.enqueue(chunk); } catch { state.cancelled = true; }
    },
    close() {
      state.cancelled = true;
      try { controller.close(); } catch { /* already closed or cancelled */ }
    },
    cancel() { state.cancelled = true; },
  };
  return state;
}
