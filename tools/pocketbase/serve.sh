#!/bin/sh
set -eu

cd "$(dirname "$0")/../.."
exec ./tools/pocketbase_0.42.3_linux_amd64/pocketbase serve \
  --http=127.0.0.1:8090 \
  --dir=tools/pocketbase_0.42.3_linux_amd64/pb_data \
  --migrationsDir=tools/pocketbase/pb_migrations \
  --hooksDir=tools/pocketbase/pb_hooks \
  --publicDir= \
  --indexFallback=false
