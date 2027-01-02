#!/bin/sh
# Invoked from a verified release directory on the Docker host. The caller
# holds the per-studio lock throughout build, activation and smoke checks.
set -eu
root=/opt/eteru-vfx
release=$(pwd)
bind=$1
port=$2
tag=$3
test -s dist/index.html && test -s dist/app.js && test -s dist/index/manifest.json
printf 'VFX_BIND=%s\nVFX_PORT=%s\nVFX_TAG=%s\nVFX_TARGET=prebuilt\n' "$bind" "$port" "$tag" >deploy.env

compose() {
  path=$1
  shift
  docker compose -p eteru-vfx --env-file "$path/deploy.env" -f "$path/compose.yaml" "$@"
}
previous=$(readlink "$root/current" || true)
compose "$release" config --quiet
compose "$release" build --quiet studio
verify() {
  compose "$release" up --no-build --detach --wait --wait-timeout 45 studio || return 1
  for file in index.html app.js app.css index/manifest.json; do
    curl -fsS --max-time 10 "http://$bind:$port/$file" | cmp - "dist/$file" || return 1
  done
}
if ! verify; then
  echo 'The new studio did not pass startup checks.' >&2
  if [ -n "$previous" ] && [ -f "$previous/deploy.env" ] && [ "$previous" != "$release" ]; then
    compose "$previous" up --no-build --detach --wait --wait-timeout 45 studio
    echo 'Restored the previous studio release.' >&2
  fi
  exit 1
fi
if [ -n "$previous" ] && [ "$previous" != "$release" ]; then
  ln -sfn "$previous" "$root/previous"
fi
ln -sfn "$release" "$root/current"
printf 'Eteru VFX %s ready at http://%s:%s/\n' "$tag" "$bind" "$port"
