#!/usr/bin/env bash
# Prints the phosh-toolkit commit .github/workflows/release.yml pins, the one pin of the
# toolkit here: Dependabot updates it, and .github/actions/native-flatpak takes the
# screenshot scripts from the same commit. Fails unless there is exactly one.
#
# Usage: scripts/toolkit-commit.sh [WORKFLOW]
set -euo pipefail
workflow=${1:-$(dirname "${BASH_SOURCE[0]}")/../.github/workflows/release.yml}
# Every use of the toolkit counts, so a job left on @main or on a tag fails too.
commit=$(sed -n 's|^ *uses: *nexumia-de/phosh-toolkit/[^@]*@\([^ ]*\).*|\1|p' "$workflow" | sort -u)
if [[ ! $commit =~ ^[0-9a-f]{40}$ ]]; then
  echo "toolkit-commit: $workflow does not pin exactly one phosh-toolkit commit" >&2
  exit 1
fi
echo "$commit"
