#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source infra/outputs.sh
settings=$(stack_outputs fengjia-base)
eval "$settings"
image=$(bash infra/image.sh | tail -1)
aws cloudformation deploy --stack-name fengjia-service --template-file infra/service.yml \
  --parameter-overrides Cluster="$Cluster" ExecutionRole="$ExecutionRole" TaskRole="$TaskRole" \
  KeyArn="$KeyArn" Table="$Table" Logs="$Logs" Image="$image" TaskSG="$TaskSG" \
  Discovery="$Discovery" Subnets="$Subnets" \
  --tags Project=fengjia --no-fail-on-empty-changeset
