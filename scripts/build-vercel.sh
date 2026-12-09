#!/usr/bin/env bash
# Build untuk deployment Vercel rp-chat-backend (dipakai oleh vercel.json).
set -euo pipefail

# 1) Kompilasi Nest: TypeScript -> dist/ (CommonJS + metadata decorator).
npm run build

# 2) Bundel entry serverless menjadi SATU file CJS: api/[...path].js
#
#    Kenapa harus dibundel: runtime Vercel menolak require() dari CJS ke paket
#    ESM-only (ERR_REQUIRE_ESM). Di proyek ini yang ESM-only antara lain
#    @nestjs/axios, axios, cache-manager, keyv, zod, @keyv/redis. Dengan esbuild
#    men-transpile mereka ke dalam bundel CJS, konflik format hilang.
#
#    --external: paket yang harus tetap di-require saat runtime
#      - pg, bcrypt        : dimuat dinamis / native (TypeORM, bcrypt)
#      - sisanya           : modul opsional Nest/TypeORM yang tidak dipakai app
EXT="
--external:pg
--external:bcrypt
--external:@nestjs/websockets
--external:class-transformer
--external:class-validator
--external:ioredis
--external:kafkajs
--external:mqtt
--external:nats
--external:redis
--external:@grpc/grpc-js
--external:@grpc/proto-loader
"

# shellcheck disable=SC2086
npx --yes esbuild serverless/entry.js \
  --bundle --platform=node --format=cjs --target=node22 \
  --log-limit=0 \
  --outfile='api/index.js' \
  $EXT

ls -la 'api/index.js'
