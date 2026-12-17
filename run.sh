#!/usr/bin/env sh
set -eu
DIR=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
cd "$DIR"

if [ ! -d node_modules ] && command -v npm >/dev/null 2>&1; then
  npm ci
fi

if [ "${1:-}" != "--web" ] && [ -f "$DIR/../../pyproject.toml" ] && command -v uv >/dev/null 2>&1; then
  cd "$DIR/../.."
  exec uv run --no-sync --package eteru-launcher eteru-launcher --threejs vfx "$@"
fi

exec node "$DIR/scripts/serve.mjs"
