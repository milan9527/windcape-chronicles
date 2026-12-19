#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source infra/outputs.sh
settings=$(stack_outputs fengjia-base)
eval "$settings"
exclude='downloads/*.apk'
if [[ "${1:-}" == --web-only ]]; then
  exclude='downloads/*'
else
  aws s3 sync frontend/downloads/ "s3://$Bucket/downloads/" --exclude '*' --include '*.apk' \
  --content-type application/vnd.android.package-archive --content-disposition attachment \
  --cache-control 'public,max-age=31536000,immutable' --only-show-errors
fi
aws s3 sync frontend/ "s3://$Bucket/" --exclude index.html --exclude "$exclude" --cache-control 'public,max-age=0,s-maxage=300,must-revalidate' --only-show-errors
aws s3 cp frontend/index.html "s3://$Bucket/index.html" --cache-control 'public,max-age=0,must-revalidate' --only-show-errors
if [[ "${1:-}" != --initial ]]; then
  edge=$(stack_outputs fengjia-edge)
  eval "$edge"
  aws cloudfront create-invalidation --distribution-id "$Distribution" --paths '/*' --query 'Invalidation.Id'
fi
