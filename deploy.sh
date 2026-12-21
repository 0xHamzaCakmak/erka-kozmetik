#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd "$(dirname "$0")"
source_dir=$PWD
mode=deploy
pull=0
for arg in "$@"; do
  case "$arg" in
    --init) mode=init ;;
    --check) mode=check ;;
    --pull) pull=1 ;;
    --help) echo 'bash deploy.sh [--init | --check] [--pull]'; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; exit 2 ;;
  esac
done
die(){ echo "ERKA: $*" >&2; exit 1; }
require(){ command -v "$1" >/dev/null || die "Missing command: $1"; }
require node
require npm
node -e 'if(+process.versions.node.split(".")[0]<22) process.exit(1)' || die 'Node.js 22+ required'
checks(){
  npm run db:check
  npm run check
  npm test
}
if [[ $mode == check ]]; then
  checks
  exit
fi

for cmd in flock curl tar pm2; do require "$cmd"; done
export ERKA_HOME="${ERKA_HOME:-$HOME/.local/share/erka}"
[[ $ERKA_HOME == /* && $ERKA_HOME != / ]] || die 'Use an absolute ERKA_HOME'
shared=$ERKA_HOME/shared
current=$ERKA_HOME/current
mkdir -p "$shared" "$ERKA_HOME/releases" "$ERKA_HOME/backups"
exec 9>"$ERKA_HOME/deploy.lock"
flock -n 9 || die 'Another deployment is running'
if ((pull)); then
  require git
  git diff --quiet && git diff --cached --quiet || die 'Dirty checkout'
  git pull --ff-only
fi
runtime=$shared/runtime.env
migrator=$shared/migration.env
require ss
pm2 ping 9>&- >/dev/null
ERKA_PORT=$(node scripts/port.cjs 9>&-)
export ERKA_PORT
echo "ERKA port: $ERKA_PORT"
if [[ -n ${ERKA_VPS_SOURCE:-} ]]; then
  [[ $mode == deploy ]] || die 'VPS setup requires normal deploy mode'
  node scripts/vps-db.cjs "$shared" "$ERKA_VPS_SOURCE"
fi
[[ -s $migrator ]] || die "Set DB_USERNAME and DB_PASSWORD in $migrator first"
node scripts/live-env.cjs "$runtime" "$mode"
chmod 600 "$runtime" "$migrator"
previous=$(readlink -f "$current" || true)
[[ -L $current || ! -e $current ]] || die 'current must be a release symlink'
[[ -L $current ]] || previous=''
release=$(mktemp -d "$ERKA_HOME/releases/$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX")
echo "Preparing $release"
tar -cf - package.json package-lock.json tsconfig.json next.config.mjs postcss.config.mjs \
  drizzle.config.ts ecosystem.config.cjs src scripts database public tests/business.ts | tar -xf - -C "$release"
cd "$release"
if [[ -n $previous && -d $previous/node_modules ]] &&
   cmp -s package-lock.json "$previous/package-lock.json" &&
   cmp -s package.json "$previous/package.json" &&
   [[ $(cat "$previous/.node-version" 2>/dev/null || true) == "$(node -v)" ]]; then
  cp -a --reflink=auto "$previous/node_modules" .
else
  npm ci --include=dev --no-audit --no-fund
fi
node -v >.node-version
checks
# Only this process receives the path to the privileged account.
flags=()
if [[ $mode == init ]]; then flags+=(--init); fi
env -i HOME="$HOME" PATH="$PATH" ERKA_MIGRATOR_FILE="$migrator" ERKA_BACKUP_DIR="$ERKA_HOME/backups" \
  node --env-file="$runtime" --import tsx scripts/migrate.ts "${flags[@]}"
env -i HOME="$HOME" PATH="$PATH" NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
  node --env-file="$runtime" node_modules/next/dist/bin/next build

switch_release(){
  ln -s "$1" "$ERKA_HOME/.next-$$" && mv -Tf "$ERKA_HOME/.next-$$" "$current"
}
# A PM2 daemon must not inherit the deployment lock or database credentials.
manager(){
  env -i HOME="$HOME" PATH="$PATH" PM2_HOME="${PM2_HOME:-$HOME/.pm2}" ERKA_HOME="$ERKA_HOME" \
    ERKA_PORT="$ERKA_PORT" pm2 "$@" 9>&-
}
restart(){
  manager startOrRestart "$current/ecosystem.config.cjs" --update-env
}
healthy(){
  for attempt in {1..30}; do
    if node scripts/port.cjs --verify 9>&- 2>/dev/null &&
       curl -fsS --max-time 3 "http://127.0.0.1:$ERKA_PORT/api/health/" 2>/dev/null | grep -q '"ok":true' &&
       curl -fsS --max-time 5 "http://127.0.0.1:$ERKA_PORT/tr/" -o /dev/null; then return 0; fi
    sleep 2
  done
  return 1
}
[[ $(node scripts/port.cjs 9>&-) == "$ERKA_PORT" ]] || die 'Port changed during build'
switch_release "$release"
if ! restart || ! healthy; then
  if [[ -n $previous && -d $previous ]]; then
    echo 'Restoring previous application. Database migrations remain in place.' >&2
    switch_release "$previous"
    restart && healthy || die 'Previous application failed its health check'
  else
    manager stop erka-web erka-worker || true
  fi
  die 'Release failed'
fi
manager save
echo "ERKA ready on 127.0.0.1:$ERKA_PORT"
