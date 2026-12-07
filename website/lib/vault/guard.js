// Seam to the network guard (stream A). The Vault imports the guard from
// here; the real checks live in ../net-guard.js: DNS-resolving entry checks,
// per-request checks, and the pinned egress proxy the engine adds in hosted mode.

export { assertPublicUrl, createRequestGuard } from '../net-guard.js';
