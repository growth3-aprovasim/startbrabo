#!/bin/sh
set -eu

escape_js() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

SUPABASE_URL_VAL="$(escape_js "${SUPABASE_URL:-}")"
SUPABASE_KEY_VAL="$(escape_js "${SUPABASE_PUBLISHABLE_KEY:-}")"
SUPABASE_TABLE_VAL="$(escape_js "${SUPABASE_TABLE:-startb_respostas}")"

cat <<EOF > /usr/share/nginx/html/env.js
window.__ENV__ = {
  SUPABASE_URL: "${SUPABASE_URL_VAL}",
  SUPABASE_PUBLISHABLE_KEY: "${SUPABASE_KEY_VAL}",
  SUPABASE_TABLE: "${SUPABASE_TABLE_VAL}"
};
EOF

exec "$@"
