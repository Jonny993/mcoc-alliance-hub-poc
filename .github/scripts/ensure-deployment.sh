#!/usr/bin/env bash
# Makes sure Vercel deployed the pushed commit. Vercel can miss a push without
# reporting anything; in that case the branch deploy hook is called instead.
# Needs: GH_TOKEN, GITHUB_REPOSITORY, GITHUB_SHA. Optional: VERCEL_DEPLOY_HOOK.
set -euo pipefail

POLL_SECONDS="${POLL_SECONDS:-15}"
APPEAR_ATTEMPTS="${APPEAR_ATTEMPTS:-16}" # 4 minutes for Vercel to report the commit
BUILD_ATTEMPTS="${BUILD_ATTEMPTS:-40}"   # 10 minutes for the build to finish

# State of the latest "Vercel" commit status: pending, success, failure, error or none.
vercel_state() {
  gh api "repos/${GITHUB_REPOSITORY}/commits/${GITHUB_SHA}/status" \
    --jq '[.statuses[] | select(.context == "Vercel") | .state] | first // "none"' ||
    echo "none"
}

wait_until_reported() {
  for ((i = 0; i < APPEAR_ATTEMPTS; i++)); do
    [[ "$(vercel_state)" != "none" ]] && return 0
    sleep "$POLL_SECONDS"
  done
  return 1
}

if ! wait_until_reported; then
  echo "::warning::Vercel reported no deployment for ${GITHUB_SHA}."
  if [[ -z "${VERCEL_DEPLOY_HOOK:-}" ]]; then
    echo "::error::The VERCEL_DEPLOY_HOOK secret is not set. Create the deployment by hand in Vercel."
    exit 1
  fi
  curl --fail --silent --show-error --retry 3 --request POST "$VERCEL_DEPLOY_HOOK" >/dev/null
  echo "Deploy hook called."
  if ! wait_until_reported; then
    echo "::error::The deploy hook was called but Vercel still reports nothing. Check the Vercel dashboard."
    exit 1
  fi
fi

for ((i = 0; i < BUILD_ATTEMPTS; i++)); do
  case "$(vercel_state)" in
  success)
    echo "Vercel deployed ${GITHUB_SHA}."
    exit 0
    ;;
  failure | error)
    echo "::error::The Vercel deployment of ${GITHUB_SHA} failed."
    exit 1
    ;;
  esac
  sleep "$POLL_SECONDS"
done

echo "::error::The Vercel deployment of ${GITHUB_SHA} did not finish in time."
exit 1
