#!/bin/sh
set -e

# Default values
export PARSER_URL="${PARSER_URL:-https://custom-parser.local}"
export MAX_UPLOAD_SIZE="${MAX_UPLOAD_SIZE:-100m}"

echo "==================================="
echo "  OneOCR Web Application"
echo "==================================="
echo "  Parser URL:      $PARSER_URL"
echo "  Max Upload Size: $MAX_UPLOAD_SIZE"
echo "==================================="

# Substitute environment variables in nginx config
envsubst '${PARSER_URL} ${MAX_UPLOAD_SIZE}' \
  < /etc/nginx/nginx.conf.template \
  > /etc/nginx/nginx.conf

# Start nginx in foreground
exec nginx -g 'daemon off;'
