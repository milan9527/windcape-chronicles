#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source infra/outputs.sh
settings=$(stack_outputs fengjia-base)
eval "$settings"
tag=$(cat backend/{app.py,Dockerfile,requirements.txt} | sha256sum | cut -c1-16)
if ! aws ecr describe-images --repository-name "${Repository#*/}" --image-ids imageTag="$tag" >/dev/null 2>&1; then
  cfg=$(mktemp -d)
  trap 'sudo rm -rf -- "$cfg"' EXIT
  aws ecr get-login-password | sudo docker --config "$cfg" login --username AWS --password-stdin "${Repository%%/*}"
  sudo docker --config "$cfg" build --platform linux/arm64 -t "$Repository:$tag" backend
  sudo docker --config "$cfg" push "$Repository:$tag"
fi
echo "$Repository:$tag"
