#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source infra/outputs.sh
settings=$(stack_outputs fengjia-base)
eval "$settings"
edge=$(stack_outputs fengjia-edge)
eval "$edge"
python3 infra/smoke.py "$Url" "$Api" "$Bucket" "${AWS_REGION:-${AWS_DEFAULT_REGION:-us-east-1}}"
