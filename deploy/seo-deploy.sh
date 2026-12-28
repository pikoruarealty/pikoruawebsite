#!/usr/bin/env bash
# Puts the current main live and waits for the result. Used by the weekly SEO agent
# (.github/workflows/seo-agent.yml), because a merge made by a workflow does not start
# ci-cd.yml by itself. ci-cd.yml repeats the checks and keeps the old version when one
# fails. The server is sometimes unreachable for a few minutes, so a failed deploy is
# tried again, twice at most. Tests: node scripts/test-seo-start.mjs
set -euo pipefail
wait_for() { ${SEO_SLEEP:-sleep} "$1"; }

before="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
gh workflow run ci-cd.yml --ref main
id=""
for _ in $(seq 1 24); do
  id="$(gh run list --workflow ci-cd.yml --event workflow_dispatch --branch main --limit 5 --json databaseId,createdAt \
    --jq "[.[] | select(.createdAt >= \"$before\")][0].databaseId // empty")"
  [ -z "$id" ] || break
  wait_for 5
done
[ -n "$id" ] || { echo "::error::The deploy did not start. Run the CI/CD workflow by hand."; exit 1; }
echo "Deploy: $GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$id" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"

for try in 1 2 3; do
  gh run watch "$id" --interval 20 --exit-status > /dev/null && exit 0
  [ "$try" -lt 3 ] || break
  echo "Deploy try $try failed; trying the failed part again in two minutes."
  wait_for 120
  gh run rerun "$id" --failed
  wait_for 20
done
echo "::error::The deploy failed three times."
exit 1
