#!/usr/bin/env bash
# CI: yalnız not dosyaları mı değişti? Çıktı: code=true|false (kuşkuda true).
set -uo pipefail
out="${GITHUB_OUTPUT:-/dev/stdout}"
base=""
if [ "${GITHUB_EVENT_NAME:-}" = "push" ] && [ "${GITHUB_REF:-}" = "refs/heads/main" ]; then
  base="${BEFORE:-}"
elif [ "${GITHUB_EVENT_NAME:-}" = "push" ] || [ "${GITHUB_EVENT_NAME:-}" = "pull_request" ]; then
  base="$(git merge-base origin/main HEAD 2>/dev/null)"
fi
code=true
if [ -n "$base" ] && files="$(git diff --name-only --no-renames "$base" HEAD 2>/dev/null)" && [ -n "$files" ]; then
  echo "$files"
  grep -qvE '^docs/|\.md$' <<<"$files" || code=false
fi
echo "code=$code" >> "$out"
echo "Sonuç: code=$code"
