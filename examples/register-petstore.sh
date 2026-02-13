#!/bin/bash
# Register the Petstore API as an Agenium agent
#
# Usage: ./register-petstore.sh <your-api-key>

API_KEY="${1:?Usage: ./register-petstore.sh <dom_api_key>}"

npx openapi-agent-bridge \
  --spec ./petstore.yaml \
  --api-key "$API_KEY" \
  --name petstore \
  --port 3100 \
  --auth-type bearer \
  --auth-token "your-petstore-api-token" \
  --hot-reload
