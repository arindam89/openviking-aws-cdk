#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <ALB_DNS_OR_URL> <TOKEN>"
  exit 1
fi

TARGET="$1"
TOKEN="$2"

if [[ "${TARGET}" =~ ^https?:// ]]; then
  URL="${TARGET%/}/mcp"
else
  URL="http://${TARGET}/mcp"
fi

curl -sS "${URL}" \
  -H 'Content-Type: application/json' \
  -H "X-Api-Key: ${TOKEN}" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'

echo
