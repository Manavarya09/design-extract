#!/usr/bin/env bash
# Egress firewall for the designlang API containers (run on the VM host, as root).
#
# Why: the app-level SSRF checks (website/lib/net-guard.js) and the egress proxy
# can be wrong or bypassed; this is the control that holds regardless. Traffic
# from the compose network is dropped if it is headed for cloud metadata
# (169.254.0.0/16), RFC1918, loopback, CGNAT, multicast, reserved or link-local
# space, for IPv4 and IPv6, and only TCP 80/443 (plus DNS) may leave at all.
# Traffic to other containers on the same network (Caddy -> api) is untouched,
# and so are replies to inbound connections.
#
#   sudo ./firewall.sh apply      install the rules, verify them, write EGRESS_FIREWALL=1 to .env
#   sudo ./firewall.sh remove     remove the rules, write EGRESS_FIREWALL=0
#   ./firewall.sh status          verify the rules are in place (exit 1 if not)
#   ./firewall.sh --dry-run apply print every command instead of running it
#
# The API refuses to run extractions in hosted mode unless EGRESS_FIREWALL=1.
# Rules are not persistent across reboots by themselves; `apply` saves them with
# netfilter-persistent when present. Re-run `apply` after anything recreates the
# compose network (the bridge name changes).
#
# Environment overrides: COMPOSE_NETWORK (default server_default), BRIDGE_IF,
# ENV_FILE (default ./.env beside this script), EXTRA_HOST_IPS.

set -euo pipefail

DRY_RUN=0
if [ "${1:-}" = "--dry-run" ]; then DRY_RUN=1; shift; fi
ACTION="${1:-}"

HERE="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="${ENV_FILE:-$HERE/.env}"
COMPOSE_NETWORK="${COMPOSE_NETWORK:-server_default}"
CHAIN4="DESIGNLANG_EGRESS"
CHAIN4_IN="DESIGNLANG_INPUT"
CHAIN6="DESIGNLANG_EGRESS6"
CHAIN6_IN="DESIGNLANG_INPUT6"

BLOCKED_V4="0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16 172.16.0.0/12 192.0.0.0/24 192.0.2.0/24 192.88.99.0/24 192.168.0.0/16 198.18.0.0/15 198.51.100.0/24 203.0.113.0/24 224.0.0.0/4 240.0.0.0/4"
BLOCKED_V6="::/128 ::1/128 ::ffff:0:0/96 64:ff9b::/96 64:ff9b:1::/48 100::/64 2001::/32 2001:db8::/32 2002::/16 fc00::/7 fe80::/10 fec0::/10 ff00::/8"

run() {
  if [ "$DRY_RUN" = 1 ]; then echo "+ $*"; else "$@"; fi
}
# Like run, but never fails the script (used for cleanup of rules that may not exist).
try() {
  if [ "$DRY_RUN" = 1 ]; then echo "+ $*"; else "$@" 2>/dev/null || true; fi
}
die() { echo "firewall.sh: $*" >&2; exit 1; }

need_root() {
  [ "$DRY_RUN" = 1 ] && return 0
  [ "$(id -u)" = 0 ] || die "run as root (sudo)"
  command -v iptables >/dev/null || die "iptables not found"
}

detect_bridge() {
  if [ -n "${BRIDGE_IF:-}" ]; then echo "$BRIDGE_IF"; return; fi
  if [ "$DRY_RUN" = 1 ]; then echo "br-designlang"; return; fi
  command -v docker >/dev/null || die "docker not found (set BRIDGE_IF to skip detection)"
  local name id
  name="$(docker network inspect -f '{{index .Options "com.docker.network.bridge.name"}}' "$COMPOSE_NETWORK" 2>/dev/null || true)"
  if [ -z "$name" ] || [ "$name" = "<no value>" ]; then
    id="$(docker network inspect -f '{{.Id}}' "$COMPOSE_NETWORK" 2>/dev/null || true)"
    [ -n "$id" ] || die "docker network '$COMPOSE_NETWORK' not found; start the stack first or set COMPOSE_NETWORK/BRIDGE_IF"
    name="br-${id:0:12}"
  fi
  echo "$name"
}

host_ips() {
  if [ "$DRY_RUN" = 1 ]; then echo "${EXTRA_HOST_IPS:-203.0.113.77}"; return; fi
  { ip -4 -o addr show 2>/dev/null | awk '{print $4}' | cut -d/ -f1; echo "${EXTRA_HOST_IPS:-}"; } | tr ' ' '\n' | sed '/^$/d' | sort -u
}

set_env_flag() {
  local value="$1"
  if [ "$DRY_RUN" = 1 ]; then echo "+ set EGRESS_FIREWALL=$value in $ENV_FILE"; return; fi
  touch "$ENV_FILE"
  if grep -q '^EGRESS_FIREWALL=' "$ENV_FILE"; then
    sed -i.bak "s/^EGRESS_FIREWALL=.*/EGRESS_FIREWALL=$value/" "$ENV_FILE" && rm -f "$ENV_FILE.bak"
  else
    echo "EGRESS_FIREWALL=$value" >> "$ENV_FILE"
  fi
}

remove_family() { # $1 iptables binary, $2 egress chain, $3 input chain, $4 bridge
  local ipt="$1" egress="$2" input="$3" br="$4"
  # Remove every jump to our chains (the bridge name may have changed since last run).
  if [ "$DRY_RUN" = 1 ]; then
    echo "+ $ipt -D DOCKER-USER -i $br -j $egress   (and any stale copies)"
    echo "+ $ipt -D INPUT -i $br -m conntrack --ctstate NEW -j $input"
  else
    while read -r line; do
      [ -n "$line" ] && $ipt ${line/-A /-D } 2>/dev/null || true
    done < <($ipt -S DOCKER-USER 2>/dev/null | grep -- "-j $egress" || true)
    while read -r line; do
      [ -n "$line" ] && $ipt ${line/-A /-D } 2>/dev/null || true
    done < <($ipt -S INPUT 2>/dev/null | grep -- "-j $input" || true)
  fi
  try $ipt -F "$egress"; try $ipt -X "$egress"
  try $ipt -F "$input";  try $ipt -X "$input"
}

apply_family() { # $1 binary, $2 egress chain, $3 input chain, $4 bridge, $5 blocked list, $6 host ips (v4 only)
  local ipt="$1" egress="$2" input="$3" br="$4" blocked="$5" hosts="${6:-}"
  remove_family "$ipt" "$egress" "$input" "$br"

  run $ipt -N "$egress"
  # Replies to connections someone made to us.
  run $ipt -A "$egress" -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
  # Container-to-container traffic on the same bridge (Caddy -> api).
  run $ipt -A "$egress" -o "$br" -j RETURN
  # DNS may go anywhere (the VCN resolver lives in 169.254.0.0/16).
  run $ipt -A "$egress" -p udp --dport 53 -j RETURN
  run $ipt -A "$egress" -p tcp --dport 53 -j RETURN
  local net h
  for net in $blocked; do run $ipt -A "$egress" -d "$net" -j DROP; done
  for h in $hosts; do run $ipt -A "$egress" -d "$h/32" -j DROP; done
  # The public internet: web ports only.
  run $ipt -A "$egress" -p tcp -m multiport --dports 80,443 -j RETURN
  run $ipt -A "$egress" -j DROP
  run $ipt -I DOCKER-USER 1 -i "$br" -j "$egress"

  # Containers talking to the host itself (not forwarded, so DOCKER-USER misses it).
  run $ipt -N "$input"
  run $ipt -A "$input" -p udp --dport 53 -j RETURN
  run $ipt -A "$input" -p tcp --dport 53 -j RETURN
  run $ipt -A "$input" -j DROP
  run $ipt -I INPUT 1 -i "$br" -m conntrack --ctstate NEW -j "$input"
}

verify_family() { # $1 binary, $2 egress chain, $3 bridge, $4 probe range
  local ipt="$1" egress="$2" br="$3" probe="$4"
  $ipt -C DOCKER-USER -i "$br" -j "$egress" 2>/dev/null || return 1
  $ipt -S "$egress" 2>/dev/null | grep -q -- "-d $probe -j DROP" || return 1
  $ipt -S "$egress" 2>/dev/null | grep -q -- "--dports 80,443 -j RETURN" || return 1
  $ipt -S "$egress" 2>/dev/null | tail -n 1 | grep -q -- "-j DROP" || return 1
}

verify_all() {
  local br="$1"
  verify_family iptables "$CHAIN4" "$br" "169.254.0.0/16" || return 1
  if command -v ip6tables >/dev/null && ip6tables -S "$CHAIN6" >/dev/null 2>&1; then
    verify_family ip6tables "$CHAIN6" "$br" "fe80::/10" || return 1
  fi
}

case "$ACTION" in
  apply)
    need_root
    BR="$(detect_bridge)"
    echo "Applying egress firewall to bridge $BR"
    apply_family iptables "$CHAIN4" "$CHAIN4_IN" "$BR" "$BLOCKED_V4" "$(host_ips)"
    if [ "$DRY_RUN" = 1 ] || command -v ip6tables >/dev/null; then
      apply_family ip6tables "$CHAIN6" "$CHAIN6_IN" "$BR" "$BLOCKED_V6" ""
    fi
    if [ "$DRY_RUN" = 0 ]; then
      verify_all "$BR" || die "verification failed; EGRESS_FIREWALL not set"
      if command -v netfilter-persistent >/dev/null; then netfilter-persistent save >/dev/null || true; fi
    fi
    set_env_flag 1
    echo "Egress firewall applied. Restart the stack: docker compose up -d"
    ;;
  remove)
    need_root
    BR="$(detect_bridge)"
    remove_family iptables "$CHAIN4" "$CHAIN4_IN" "$BR"
    if [ "$DRY_RUN" = 1 ] || command -v ip6tables >/dev/null; then
      remove_family ip6tables "$CHAIN6" "$CHAIN6_IN" "$BR"
    fi
    set_env_flag 0
    echo "Egress firewall removed. Hosted extractions will refuse to run."
    ;;
  status)
    BR="$(detect_bridge)"
    if verify_all "$BR"; then echo "egress firewall: active on $BR"; else echo "egress firewall: NOT active" >&2; exit 1; fi
    ;;
  *)
    sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'
    exit 2
    ;;
esac
