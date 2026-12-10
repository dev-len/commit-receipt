#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
PROJECT_NAME="commit-receipt"
ENV_FILE=".env.local"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "missing $ENV_FILE" >&2
  exit 1
fi

get_env() {
  local wanted="$1"
  python - "$ENV_FILE" "$wanted" <<'PY'
import sys
path, wanted = sys.argv[1], sys.argv[2]
value = ""
for raw in open(path, encoding="utf-8"):
    line = raw.strip()
    if not line or line.startswith("#") or "=" not in line:
        continue
    key, val = line.split("=", 1)
    if key == wanted:
        value = val.strip().strip('"').strip("'")
print(value, end="")
PY
}

missing=0
for name in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY GITHUB_TOKEN; do
  if [[ -z "$(get_env "$name")" ]]; then
    echo "missing $name in $ENV_FILE" >&2
    missing=1
  fi
done
[[ "$missing" == 0 ]] || exit 1

if ! npx vercel project inspect "$PROJECT_NAME" >/dev/null 2>&1; then
  npx vercel project create "$PROJECT_NAME"
fi
npx vercel link --yes --project "$PROJECT_NAME"
npx vercel project update "$PROJECT_NAME" --framework nextjs --auto-detect build-command --auto-detect output-directory --auto-detect install-command >/dev/null
npx vercel project protection disable "$PROJECT_NAME" --sso --yes >/dev/null || true
echo "project ready: nextjs public production"

add_config_env() {
  local name="$1"
  get_env "$name" | npx vercel env add "$name" --environment production --force --yes --no-sensitive >/dev/null
  echo "env ready: $name"
}

add_secret_env() {
  local name="$1"
  get_env "$name" | npx vercel env add "$name" --environment production --force --yes --sensitive >/dev/null
  echo "env ready: $name (value hidden)"
}

add_config_env NEXT_PUBLIC_SUPABASE_URL
add_config_env NEXT_PUBLIC_SUPABASE_ANON_KEY
add_secret_env GITHUB_TOKEN

log_file="$(mktemp)"
npx vercel --prod --yes --verify 2>&1 | tee "$log_file"
url=$(grep -Eo 'https://[A-Za-z0-9.-]+\.vercel\.app' "$log_file" | tail -1 || true)
rm -f "$log_file"
if [[ -n "$url" ]]; then
  echo "URL: $url"
fi
