#!/usr/bin/env bash
# Retry only the observed transient image optimizer binary download failures.
set -euo pipefail

log=$(mktemp)
trap 'rm -f "$log"' EXIT

for attempt in 1 2 3; do
  echo "Dependency installation attempt $attempt/3"
  if npm ci --legacy-peer-deps 2>&1 | tee "$log"; then
    exit 0
  else
    status=$?
  fi

  if (( attempt == 3 )) || ! grep -Eq 'npm (error|ERR!) path .*/node_modules/(pngquant-bin|mozjpeg)[[:space:]]*$' "$log" || ! grep -Eq 'Response code 503|HTTP[ /]+503' "$log"; then
    echo "Dependency installation failed (exit $status); no further retries." >&2
    exit "$status"
  fi

  delay=$((20 * attempt))
  echo "Transient pngquant-bin or mozjpeg HTTP 503 detected; retrying in ${delay}s." >&2
  sleep "$delay"
done
