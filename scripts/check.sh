#!/usr/bin/env bash
# The checks of this repository's CI, in one command: run it before every
# push. The jobs of .github/workflows/ci.yml call it with their part, so
# both run the same.
#
# Usage: scripts/check.sh [PART [STEP [ARGUMENT...]]]
#
#   scripts/check.sh              the root checks and every part
#   scripts/check.sh root         the checks that span the parts
#   scripts/check.sh PART         model, host, list, gjs, mixtura, culina,
#                                 emptio or domus
#   scripts/check.sh PART e2e     the browser checks of mixtura, culina,
#                                 emptio or domus
#   scripts/check.sh mixtura e2e:slow   the same on a slow device
#   scripts/check.sh model pack   packs the model, installs it elsewhere
#   scripts/check.sh site         builds the whole address, browser checks
#
# Arguments after the step go to its script, e.g.
#   scripts/check.sh mixtura e2e --shard=1/3
#
# Runs npm ci first when node_modules is missing or older than the lock
# file, and builds the model again when its source is newer than its
# build. Do not run "model" beside another part in the same checkout: it
# rebuilds what the apps import. Not covered: the native apps' jobs (docs/development.md).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

parts=(root model host list gjs mixtura culina emptio domus)

usage() {
  sed -n '/^# Usage/,/^#   scripts\/check.sh mixtura e2e --shard/s/^# \{0,1\}//p' scripts/check.sh >&2
  exit 2
}

part=${1:-all}
step=${2:-check}
shift $(($# < 2 ? $# : 2))
case "$part $step" in
  'all check' | 'site check' | 'model pack' | 'mixtura e2e:slow') ;;
  'mixtura e2e' | 'culina e2e' | 'emptio e2e' | 'domus e2e') ;;
  *' check') [[ " ${parts[*]} " == *" $part "* ]] || usage ;;
  *) usage ;;
esac
# Only the browser scripts take arguments; elsewhere they would be lost.
[[ $# == 0 || $step == e2e* ]] || usage

prepare() {
  # npm writes this file at the end of an install.
  if [[ ! -e node_modules/.package-lock.json ||
        package-lock.json -nt node_modules/.package-lock.json ]]; then
    npm ci
  fi
  # The apps import the model's build, which npm ci makes: after a pull or
  # an edit it would be an old one.
  local built=packages/model/dist/index.d.ts
  if [[ ! -e $built ||
        -n $(find packages/model/src packages/model/*.* -newer "$built" -print -quit) ]]; then
    # A failed build leaves files too: without this one the next run builds
    # again instead of checking against them.
    npm run build -w @nexumia-de/materia || {
      rm -f "$built"
      exit 1
    }
  fi
}

# The Chromium named in PLAYWRIGHT_CHROMIUM_PATH, Playwright's own, the one
# a cloud session has beside it, or a new install, in this order.
chromium() {
  local own
  own=$(node -p "require('playwright').chromium.executablePath()")
  if [[ -z ${PLAYWRIGHT_CHROMIUM_PATH:-} && ! -e $own ]]; then
    if [[ -x ${PLAYWRIGHT_BROWSERS_PATH:-}/chromium ]]; then
      export PLAYWRIGHT_CHROMIUM_PATH=$PLAYWRIGHT_BROWSERS_PATH/chromium
    else
      npx playwright install --with-deps chromium
    fi
  fi
  # Mixtura's scripts read a variable of their own.
  if [[ -n ${PLAYWRIGHT_CHROMIUM_PATH:-} ]]; then
    export MIXTURA_CHROMIUM=${MIXTURA_CHROMIUM:-$PLAYWRIGHT_CHROMIUM_PATH}
  fi
}

# One run at a time installs; the lock ends before the checks.
exec 9<scripts
flock 9
prepare 9<&-
exec 9<&-

case "$part $step" in
  'all check')
    for each in "${parts[@]}"; do npm run "check:$each"; done
    ;;
  'site check')
    chromium
    npm run e2e:site
    ;;
  'model pack') node packages/model/scripts/consumer-check.mjs ;;
  *' check') npm run "check:$part" ;;
  *)
    chromium
    # Mixtura's browser scripts open the build, the others build themselves.
    [[ $part != mixtura ]] || npm run build -w mixtura
    npm run "$step" -w "@$part/app" -- "$@"
    ;;
esac
echo "check: passed."
