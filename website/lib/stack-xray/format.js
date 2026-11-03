// Display helpers for the Stack tab. Kept apart from view.js so the client
// bundle does not pull in the signatures.

// React and Next.js canaries read "19.3.0-canary-e84e1492-20261031": the tile
// shows "19.3.0 canary", the drawer and the tooltip the whole string.
export function shortVersion(v) {
  const m = /^(\d+\.\d+\.\d+)-(canary|rc|beta|alpha|next|experimental)\b/i.exec(String(v || ''));
  return m ? `${m[1]} ${m[2].toLowerCase()}` : String(v || '');
}
