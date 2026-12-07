#!/usr/bin/env bash
# Deploy the API with (nearly) zero downtime: blue/green for the api container.
#
#   ./deploy.sh user@host            from your laptop: rsync the repo to the VM,
#                                    then build and switch there
#   ./deploy.sh --local              on the VM, from the checkout: build and switch
#   ./deploy.sh rollback             on the VM: go back to the previous colour
#   ./deploy.sh status               on the VM: which colour is live, health of each
#   ./deploy.sh --dry-run ...        print what would run
#
# What a deploy does, in order:
#   1. rsync the repo to $REMOTE_DIR (laptop mode only; never touches .env or data)
#   2. docker build -> image designlang-api:<release>
#   3. start the idle colour with the new image (the live one keeps serving)
#   4. wait until the new container is healthy AND /api/ready says 200
#      (Supabase reachable, disk, Chromium, egress proxy, firewall flag)
#   5. point Caddy at it (caddy/upstream.caddy) and reload Caddy, which is graceful
#   6. restart the worker on the new image (it drains for up to 75 s first)
#   7. stop the old colour with a 75 s grace: it drains its runs and refunds the
#      credits of any it has to cut off. It is stopped, not removed, so rollback
#      is a start and a flip.
# If step 3 or 4 fails the new container is removed and nothing changes for users.
#
# Env: REMOTE_DIR (default ~/design-extract), SSH_OPTS, READY_TIMEOUT (default 180 s).

set -euo pipefail

DRY_RUN=0
MODE=""
HOST=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --local) MODE=local ;;
    rollback|status) MODE="$1" ;;
    -h|--help) sed -n '2,26p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) HOST="$1"; MODE="${MODE:-remote}" ;;
  esac
  shift
done
[ -n "$MODE" ] || { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }

HERE="$(cd "$(dirname "$0")" && pwd)"
REMOTE_DIR="${REMOTE_DIR:-design-extract}"
READY_TIMEOUT="${READY_TIMEOUT:-180}"
STATE="$HERE/.env"   # compose reads it for ${API_IMAGE_*} too, so plain `docker compose` agrees with deploy.sh
UPSTREAM="$HERE/caddy/upstream.caddy"

run() { if [ "$DRY_RUN" = 1 ]; then echo "+ $*"; else "$@"; fi; }
log() { echo "[deploy] $*"; }
die() { echo "[deploy] $*" >&2; exit 1; }

dc() { (cd "$HERE" && docker compose "$@"); }

# ---- laptop mode: ship the files, then run --local on the VM ---------------
if [ "$MODE" = remote ]; then
  REPO_ROOT="$(cd "$HERE/../.." && pwd)"
  # shellcheck disable=SC2086
  run rsync -az --delete \
    --exclude '.git' --exclude 'node_modules' --exclude '.next' --exclude 'out' \
    --exclude 'website/server/.env' \
    --exclude 'website/.env*' \
    -e "ssh ${SSH_OPTS:-}" "$REPO_ROOT/" "$HOST:$REMOTE_DIR/"
  # shellcheck disable=SC2086
  run ssh ${SSH_OPTS:-} "$HOST" "cd $REMOTE_DIR/website/server && ./deploy.sh --local"
  exit 0
fi

# ---- state -----------------------------------------------------------------
get() { grep -s "^$1=" "$STATE" | tail -n1 | cut -d= -f2- || true; }
put() {
  [ "$DRY_RUN" = 1 ] && { echo "+ set $1=$2 in $STATE"; return; }
  touch "$STATE"
  if grep -q "^$1=" "$STATE"; then sed -i.bak "s|^$1=.*|$1=$2|" "$STATE" && rm -f "$STATE.bak"; else echo "$1=$2" >> "$STATE"; fi
}
other() { [ "$1" = blue ] && echo green || echo blue; }
image_var() { echo "API_IMAGE_$(echo "$1" | tr a-z A-Z)"; }

[ -e "$STATE" ] || touch "$STATE"
ACTIVE="$(get ACTIVE)"; ACTIVE="${ACTIVE:-blue}"
IDLE="$(other "$ACTIVE")"

wait_ready() { # $1 colour
  [ "$DRY_RUN" = 1 ] && { echo "+ wait for api-$1 to be healthy and ready"; return 0; }
  local svc="api-$1" waited=0 cid
  cid="$(dc ps -q "$svc")"
  log "waiting for $svc to be healthy and ready (up to ${READY_TIMEOUT}s)"
  while [ "$waited" -lt "$READY_TIMEOUT" ]; do
    health="$(docker inspect -f '{{.State.Health.Status}}' "$cid" 2>/dev/null || echo none)"
    if [ "$health" = healthy ] && dc exec -T "$svc" node -e "fetch('http://127.0.0.1:3000/api/ready?fresh=1').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
      return 0
    fi
    sleep 3; waited=$((waited + 3))
  done
  return 1
}

point_caddy() { # $1 colour
  [ "$DRY_RUN" = 1 ] && { echo "+ point caddy/upstream.caddy at api-$1:3000 and reload caddy"; return; }
  sed -i.bak "s|reverse_proxy api-[a-z]*:3000|reverse_proxy api-$1:3000|" "$UPSTREAM" && rm -f "$UPSTREAM.bak"
  dc exec -T caddy caddy reload --config /etc/caddy/Caddyfile
}

# ---- commands --------------------------------------------------------------
case "$MODE" in
  status)
    log "live colour: $ACTIVE"
    for c in blue green; do
      cid="$(dc ps -aq "api-$c" 2>/dev/null || true)"
      if [ -n "$cid" ]; then echo "api-$c: $(docker inspect -f '{{.State.Status}} / {{.State.Health.Status}} / {{.Config.Image}}' "$cid")"; else echo "api-$c: not created"; fi
    done
    dc ps worker caddy
    ;;

  rollback)
    PREV="$(get PREVIOUS)"
    [ -n "$PREV" ] || die "no previous colour recorded; nothing to roll back to"
    [ "$PREV" = "$ACTIVE" ] && die "previous colour is already live"
    log "rolling back: $ACTIVE -> $PREV"
    run dc up -d --no-deps "api-$PREV"
    wait_ready "$PREV" || die "api-$PREV did not become ready; leaving $ACTIVE live"
    point_caddy "$PREV"
    put PREVIOUS "$ACTIVE"
    put ACTIVE "$PREV"
    # The worker follows the live image, so queue code and API stay in step.
    put API_IMAGE_WORKER "$(get "$(image_var "$PREV")")"
    run dc up -d --no-deps worker
    run dc stop -t 75 "api-$ACTIVE"
    log "rolled back to $PREV"
    ;;

  local)
    command -v docker >/dev/null || die "docker not found"
    [ -f "$HERE/.env" ] || die "$HERE/.env is missing (copy .env.example)"
    RELEASE="$(git -C "$HERE" rev-parse --short HEAD 2>/dev/null || date -u +%Y%m%d%H%M%S)-$(date -u +%H%M%S)"
    IMAGE="designlang-api:$RELEASE"
    IDLE_VAR="$(image_var "$IDLE")"
    OLD_IMAGE="$(get "$(image_var "$ACTIVE")")"

    log "building $IMAGE (live: $ACTIVE, deploying to: $IDLE)"
    run docker build -f "$HERE/Dockerfile" -t "$IMAGE" "$HERE/../.."
    put "$IDLE_VAR" "$IMAGE"
    [ -n "$OLD_IMAGE" ] || put "$(image_var "$ACTIVE")" "designlang-api:$ACTIVE"

    # First deploy ever: nothing is running yet, so bring up the base stack.
    if [ -z "$(dc ps -q caddy 2>/dev/null)" ]; then
      log "first deploy: starting the whole stack on $IDLE"
      put ACTIVE "$IDLE"; put API_IMAGE_WORKER "$IMAGE"
      sed -i.bak "s|reverse_proxy api-[a-z]*:3000|reverse_proxy api-$IDLE:3000|" "$UPSTREAM" 2>/dev/null && rm -f "$UPSTREAM.bak"
      run dc up -d "api-$IDLE" worker backup caddy
      wait_ready "$IDLE" || die "first start did not become ready: docker compose logs api-$IDLE"
      log "up on $IDLE. Next: sudo ./firewall.sh apply, then ./deploy.sh --local again"
      exit 0
    fi

    run dc up -d --no-deps --force-recreate "api-$IDLE"
    if ! wait_ready "$IDLE"; then
      log "api-$IDLE failed its checks; last log lines:"
      dc logs --tail 40 "api-$IDLE" || true
      run dc rm -sf "api-$IDLE"
      put "$IDLE_VAR" "${OLD_IMAGE:-designlang-api:$IDLE}"
      die "deploy aborted; $ACTIVE is still live and untouched"
    fi

    point_caddy "$IDLE"
    put PREVIOUS "$ACTIVE"
    put ACTIVE "$IDLE"
    put API_IMAGE_WORKER "$IMAGE"
    log "$IDLE is live; restarting the worker on the new image"
    run dc up -d --no-deps worker
    log "draining $ACTIVE (up to 75 s)"
    run dc stop -t 75 "api-$ACTIVE"
    # Keep the last few images for rollback; drop older ones.
    if [ "$DRY_RUN" = 0 ]; then
      docker image ls designlang-api --format '{{.Tag}}' | grep -vE '^(blue|green|local)$' | tail -n +4 | while read -r t; do
        docker image rm "designlang-api:$t" >/dev/null 2>&1 || true
      done
    fi
    log "deployed $RELEASE on $IDLE. Roll back with: ./deploy.sh rollback"
    ;;
esac
