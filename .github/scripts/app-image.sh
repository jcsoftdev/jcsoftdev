#!/usr/bin/env bash
set -euo pipefail

usage="usage: app-image.sh <inputs|tag|build|needs-deploy|promote|mark-deployed> <app>"
command=${1:?$usage}
app=${2:?$usage}
image="${IMAGE_PREFIX:-ghcr.io/jcsoftdev/jcsoftdev}-${app}"
dockerfile="apps/${app}/Dockerfile"

paths_copied_by_dockerfile() {
  awk '$1 == "COPY" && !/--from=/ { for (i = 2; i < NF; i++) if ($i !~ /^--/) print $i }' "$dockerfile"
}

image_inputs() {
  { printf '%s\n' "$dockerfile" .dockerignore; paths_copied_by_dockerfile; } | sort -u
}

fail_if_not_committed() {
  git cat-file -e "HEAD:$1" 2>/dev/null && return
  echo "${dockerfile} copies $1, which is not in this commit" >&2
  return 1
}

content_tag() {
  local paths=() path
  while IFS= read -r path; do
    fail_if_not_committed "$path" || return 1
    paths+=("$path")
  done < <(image_inputs)

  local files_outside_dockerignore
  files_outside_dockerignore=$(git ls-tree -r HEAD -- "${paths[@]}" | grep -Ev '(\.test\.tsx?|README\.md)$')
  printf 'in-%s\n' "$(git hash-object --stdin <<<"$files_outside_dockerignore" | cut -c1-16)"
}

published_digest() {
  docker buildx imagetools inspect "${image}:$1" --format '{{.Manifest.Digest}}'
}

retag() {
  docker buildx imagetools create --prefer-index=false --tag "${image}:$2" "${image}:$1"
}

build_and_push() {
  docker buildx create --use --driver docker-container >/dev/null
  docker buildx build . \
    --file "$dockerfile" \
    --platform linux/amd64 \
    --provenance=false \
    --label "org.opencontainers.image.source=https://github.com/jcsoftdev/jcsoftdev" \
    --cache-from "type=registry,ref=${image}:buildcache" \
    --cache-to "type=registry,ref=${image}:buildcache,mode=max" \
    --tag "${image}:$1" \
    --push
}

tag=$(content_tag)

case "$command" in
  inputs) image_inputs ;;
  tag) echo "$tag" ;;
  build)
    if published_digest "$tag" 2>/dev/null; then
      echo "${app}: ${tag} is already published"
    else
      build_and_push "$tag"
    fi
    ;;
  needs-deploy)
    wanted=$(published_digest "$tag")
    deployed=$(published_digest deployed 2>/dev/null || true)
    if [ "$wanted" = "$deployed" ]; then echo false; else echo true; fi
    ;;
  promote) retag "$tag" main ;;
  mark-deployed) retag "$tag" deployed ;;
  *)
    echo "$usage" >&2
    exit 1
    ;;
esac
