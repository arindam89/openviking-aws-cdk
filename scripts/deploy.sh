#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

if [[ -f .env ]]; then
  # shellcheck disable=SC1091
  source .env
fi

export AWS_REGION="${AWS_REGION:-us-east-1}"

npm install
npx cdk bootstrap "aws://${AWS_ACCOUNT_ID}/${AWS_REGION}"
npx cdk deploy --require-approval never
