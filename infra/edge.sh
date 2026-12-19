#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source infra/outputs.sh
settings=$(stack_outputs fengjia-base)
eval "$settings"
aws cloudformation deploy --stack-name fengjia-edge --template-file infra/edge.yml \
  --parameter-overrides Bucket="$Bucket" Link="$Link" Discovery="$Discovery" KeyArn="$KeyArn" \
  --tags Project=fengjia --no-fail-on-empty-changeset
