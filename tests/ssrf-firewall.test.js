// firewall.sh is root-only and Linux-only, so these tests use --dry-run, which
// prints the exact commands. They pin down the rule set, not the kernel.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'website', 'server', 'firewall.sh');
const dry = (...args) => execFileSync('bash', [script, '--dry-run', ...args], { encoding: 'utf8' });

test('firewall.sh parses', () => {
  execFileSync('bash', ['-n', script]);
});

test('apply drops every IPv4 non-public range for traffic from the bridge', () => {
  const out = dry('apply');
  for (const net of ['169.254.0.0/16', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '100.64.0.0/10', '127.0.0.0/8',
    '224.0.0.0/4', '240.0.0.0/4', '0.0.0.0/8', '198.18.0.0/15', '192.0.0.0/24']) {
    assert.match(out, new RegExp(`iptables -A DESIGNLANG_EGRESS -d ${net.replace(/[./]/g, '\\$&')} -j DROP`), net);
  }
});

test('apply drops every IPv6 non-public range', () => {
  const out = dry('apply');
  for (const net of ['::1/128', 'fc00::/7', 'fe80::/10', 'ff00::/8', '::ffff:0:0/96', '64:ff9b::/96', '2002::/16', '2001:db8::/32']) {
    assert.ok(out.includes(`ip6tables -A DESIGNLANG_EGRESS6 -d ${net} -j DROP`), net);
  }
});

test('apply drops the host\'s own addresses', () => {
  const out = execFileSync('bash', [script, '--dry-run', 'apply'], { encoding: 'utf8', env: { ...process.env, EXTRA_HOST_IPS: '10.99.0.4' } });
  assert.ok(out.includes('-d 10.99.0.4/32 -j DROP'));
});

test('only tcp 80/443 and DNS are allowed out, then everything else is dropped', () => {
  for (const [ipt, chain] of [['iptables', 'DESIGNLANG_EGRESS'], ['ip6tables', 'DESIGNLANG_EGRESS6']]) {
    const lines = dry('apply').split('\n').filter((l) => l.includes(`${ipt} -A ${chain} `));
    assert.ok(lines.some((l) => l.includes('-p tcp -m multiport --dports 80,443 -j RETURN')));
    assert.ok(lines.some((l) => l.includes('-p udp --dport 53 -j RETURN')));
    assert.equal(lines.at(-1).trim().endsWith(`${chain} -j DROP`), true, 'last rule is a catch-all DROP');
    // Every DROP of a range comes before the web-ports allow, or it would be bypassed.
    const allow = lines.findIndex((l) => l.includes('--dports 80,443'));
    const lastRangeDrop = lines.map((l, i) => (l.includes(' -d ') && l.includes('-j DROP') ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
    assert.ok(lastRangeDrop < allow, `${ipt}: range drops must precede the 80/443 allow`);
  }
});

test('intra-network traffic and replies are exempt, and the chain is hooked first in DOCKER-USER', () => {
  const out = dry('apply');
  assert.match(out, /DESIGNLANG_EGRESS -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN/);
  assert.match(out, /DESIGNLANG_EGRESS -o br-designlang -j RETURN/);
  assert.match(out, /iptables -I DOCKER-USER 1 -i br-designlang -j DESIGNLANG_EGRESS/);
  assert.match(out, /iptables -I INPUT 1 -i br-designlang -m conntrack --ctstate NEW -j DESIGNLANG_INPUT/);
});

test('apply sets EGRESS_FIREWALL=1 and remove sets it to 0', () => {
  assert.match(dry('apply'), /set EGRESS_FIREWALL=1/);
  assert.match(dry('remove'), /set EGRESS_FIREWALL=0/);
});

test('without root and not dry-run, apply refuses', { skip: process.getuid?.() === 0 }, () => {
  assert.throws(() => execFileSync('bash', [script, 'apply'], { stdio: 'pipe' }), /run as root|iptables not found/);
});
