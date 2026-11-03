// Running a stranger's repo (npm install, next build, next start) without
// letting it reach anything it should not.
//
// Every step runs as a separate process with:
//   - a clean environment: PATH, HOME and TMPDIR inside the work folder, no
//     server secrets (Supabase keys, DEBT_SECRET, AI keys never reach it)
//   - an OS sandbox:
//       macOS  sandbox-exec: writes only inside the work folder (and the npm
//              cache), reads of the home folder's secrets and the server's own
//              folder denied, outbound network only to the allowlist proxy port
//              (or nowhere), listening only on the one localhost port it is given
//       Linux  bubblewrap: new user, pid, ipc and network namespaces, the work
//              folder the only writable bind, the server's folder hidden
//   - limits: wall-clock timeout (the whole process group is killed), CPU
//     seconds, file size, open files, and a Node heap cap
//   - install with --ignore-scripts, the registry pinned, and the repo's
//     .npmrc / .yarnrc removed first (see app-verify.js), so no repo code runs
//     during install and the install cannot be pointed at another host
//
// sandboxBackend() returns null when no sandbox is available, or when hosted
// app runs are not switched on (RETHEME_APP_VERIFY=1). The caller then
// verifies with the Verified Clone kit render instead and says so.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const STEP_LIMITS = Object.freeze({
  install: { timeoutMs: 300_000, cpuSeconds: 600, heapMb: 2048 },
  build: { timeoutMs: 300_000, cpuSeconds: 900, heapMb: 3072 },
  serve: { timeoutMs: 120_000, cpuSeconds: 300, heapMb: 1024 },
  fileBlocks: 2 * 1024 * 1024,      // 1 KiB blocks: no single file over 2 GiB
  openFiles: 4096,
  logBytes: 64 * 1024,
});

function which(bin) {
  const r = spawnSync('/usr/bin/which', [bin], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

/** 'sandbox-exec' | 'bwrap' | null */
export function sandboxBackend(env = process.env, platform = process.platform) {
  if (env.RETHEME_APP_VERIFY !== '1') return null;
  if (platform === 'darwin' && existsSync('/usr/bin/sandbox-exec')) return 'sandbox-exec';
  if (platform === 'linux' && which('bwrap')) return 'bwrap';
  return null;
}

const SECRET_DIRS = ['.ssh', '.aws', '.config', '.gnupg', '.docker', '.kube', '.azure', '.gcloud', '.netrc', '.npmrc', '.yarnrc', '.git-credentials', '.claude', 'Library/Keychains', 'Library/Application Support', 'Library/Cookies'];

const q = (s) => `"${String(s).replace(/["\\]/g, '\\$&')}"`;

/** The SBPL profile for one step. */
export function sandboxProfile({ work, cache = null, proxyPort = null, listenPort = null, home = homedir(), hide = [] }) {
  const lines = [
    '(version 1)',
    '(allow default)',
    '(deny network-outbound)',
    '(allow network-outbound (remote unix-socket))',
    '(deny network-bind)',
    '(allow network-bind (local unix-socket))',
  ];
  if (proxyPort) lines.push(`(allow network-outbound (remote ip "localhost:${Number(proxyPort)}"))`);
  if (listenPort) {
    lines.push(`(allow network-bind (local ip "localhost:${Number(listenPort)}"))`);
    lines.push(`(allow network-outbound (remote ip "localhost:${Number(listenPort)}"))`);
  }
  lines.push('(deny file-write*)');
  const writable = [work, cache].filter(Boolean);
  lines.push(`(allow file-write* ${writable.map((p) => `(subpath ${q(p)})`).join(' ')} (literal "/dev/null") (literal "/dev/zero") (literal "/dev/tty") (regex #"^/dev/fd/"))`);
  const denyRead = [...SECRET_DIRS.map((d) => join(home, d)), ...hide];
  lines.push(`(deny file-read* ${denyRead.map((p) => `(subpath ${q(p)})`).join(' ')})`);
  return lines.join('\n');
}

/** bubblewrap arguments for one step (Linux). */
export function bwrapArgs({ work, cache = null, network = false, hide = [] }) {
  const args = ['--die-with-parent', '--new-session', '--unshare-user', '--unshare-pid', '--unshare-ipc', '--unshare-uts', '--unshare-cgroup-try'];
  if (!network) args.push('--unshare-net');
  args.push('--ro-bind', '/usr', '/usr', '--ro-bind-try', '/lib', '/lib', '--ro-bind-try', '/lib64', '/lib64', '--ro-bind-try', '/bin', '/bin',
    '--ro-bind-try', '/etc/ssl', '/etc/ssl', '--ro-bind-try', '/etc/resolv.conf', '/etc/resolv.conf', '--ro-bind-try', '/etc/hosts', '/etc/hosts',
    '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp', '--bind', work, work);
  if (cache) args.push('--bind', cache, cache);
  for (const h of hide) args.push('--tmpfs', h);
  args.push('--chdir', work);
  return args;
}

/**
 * runStep({ backend, cmd, args, cwd, work, phase, proxyPort, listenPort, env, onLine, keepRunning })
 *   -> Promise<{ code, signal, timedOut, log }>, or with keepRunning a handle { ready, stop(), done }
 */
export function runStep(o) {
  const lim = STEP_LIMITS[o.phase];
  const env = {
    PATH: [join(o.work, 'app', 'node_modules', '.bin'), '/usr/local/bin', '/opt/homebrew/bin', '/usr/bin', '/bin'].join(':'),
    HOME: join(o.work, 'home'),
    TMPDIR: join(o.work, 'tmp'),
    NODE_ENV: o.phase === 'install' ? 'development' : 'production',
    NEXT_TELEMETRY_DISABLED: '1',
    CI: '1',
    NODE_OPTIONS: `--max-old-space-size=${lim.heapMb}`,
    ...(o.proxyPort ? { HTTPS_PROXY: `http://127.0.0.1:${o.proxyPort}`, https_proxy: `http://127.0.0.1:${o.proxyPort}`, npm_config_https_proxy: `http://127.0.0.1:${o.proxyPort}`, npm_config_proxy: `http://127.0.0.1:${o.proxyPort}` } : {}),
    ...(o.env || {}),
  };
  const limits = `ulimit -t ${lim.cpuSeconds}; ulimit -f ${STEP_LIMITS.fileBlocks}; ulimit -n ${STEP_LIMITS.openFiles}; exec "$@"`;
  let file;
  let argv;
  if (o.backend === 'sandbox-exec') {
    file = '/usr/bin/sandbox-exec';
    argv = ['-p', sandboxProfile({ work: o.work, cache: o.cache, proxyPort: o.proxyPort, listenPort: o.listenPort, hide: o.hide || [] }), '/bin/sh', '-c', limits, 'sh', o.cmd, ...o.args];
  } else if (o.backend === 'bwrap') {
    file = 'bwrap';
    argv = [...bwrapArgs({ work: o.work, cache: o.cache, network: !!o.proxyPort, hide: o.hide || [] }), '/bin/sh', '-c', limits, 'sh', o.cmd, ...o.args];
  } else {
    throw new Error('No sandbox backend: refusing to run repo code.');
  }

  const child = spawn(file, argv, { cwd: o.cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  const add = (chunk) => {
    const s = chunk.toString('utf8');
    log = (log + s).slice(-STEP_LIMITS.logBytes);
    if (o.onLine) for (const line of s.split('\n')) if (line.trim()) o.onLine(line);
  };
  child.stdout.on('data', add);
  child.stderr.on('data', add);
  const kill = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } };
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; kill(); }, o.timeoutMs ?? lim.timeoutMs);
  const done = new Promise((resolve) => {
    child.on('close', (code, signal) => { clearTimeout(timer); resolve({ code, signal, timedOut, log }); });
    child.on('error', () => { clearTimeout(timer); resolve({ code: -1, signal: null, timedOut, log }); });
  });
  if (o.keepRunning) return { child, done, stop: async () => { kill(); await done; }, log: () => log };
  return done;
}
