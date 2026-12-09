'use strict';

/*
 * Sumber entry serverless Vercel untuk NestJS (rp-chat-backend).
 *
 * File ini TIDAK dipakai langsung oleh Vercel. Saat build, esbuild membundel
 * file ini (beserta semua dependency, termasuk paket ESM-only seperti
 * @nestjs/axios / axios / cache-manager / keyv) menjadi satu file CJS:
 *
 *     api/[...path].js
 *
 * Alasannya: runtime Vercel menolak `require()` terhadap paket ESM
 * (ERR_REQUIRE_ESM), sementara app Nest dikompilasi sebagai CommonJS.
 * Bundling membuat semua ESM ikut ditranspilasi ke CJS sehingga tidak ada
 * lagi require() lintas format saat runtime.
 *
 * vercel.json me-rewrite "/:path*" -> "/api?path=:path*": fungsi selalu
 * dipanggil di route tetap "/api" sementara path asli dititipkan di query
 * param `path`, lalu direkonstruksi oleh normalizeRequestUrl() sehingga Nest
 * melihat path asli ("/health", "/auth/login", ...). Aplikasi Nest di-bootstrap
 * sekali dan dipakai ulang selama instance function masih hidup.
 */

require('reflect-metadata');

// Ditulis sebagai require statis supaya Vercel (nft) ikut mengunggah paket ini
// ke dalam function; TypeORM memuatnya lewat `require` dinamis (nama modul
// berupa variabel) sehingga tidak terdeteksi tracer.
require('pg');
require('bcrypt');

const express = require('express');
const helmet = require('helmet');
const { NestFactory } = require('@nestjs/core');
const { ExpressAdapter } = require('@nestjs/platform-express');
const {
  WINSTON_MODULE_NEST_PROVIDER,
  WINSTON_MODULE_PROVIDER,
} = require('nest-winston');

// Hasil `nest build` (CommonJS) dipakai apa adanya, bukan TS, supaya metadata
// decorator (emitDecoratorMetadata) tetap utuh dan DI Nest tidak pecah.
const { AppModule } = require('../dist/app.module');
const {
  HttExceptionfilter,
} = require('../dist/Commons/filters/http-exception.filter');

const ORIGIN_DEV = [
  'http://localhost:3000',
  'http://localhost:4173',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://localhost:5177',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
  'http://127.0.0.1:5176',
  'http://127.0.0.1:5177',
];

// Sama seperti src/main.ts, ditambah host deployment sendiri (VERCEL_URL)
// supaya front-end yang di-host di Vercel bisa memanggil API ini.
function corsOrigins() {
  const fromEnv = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const deployOrigins = [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]
    .filter(Boolean)
    .map((host) => `https://${host}`);

  const list =
    fromEnv.length > 0
      ? [...fromEnv, ...deployOrigins]
      : [...deployOrigins, ...ORIGIN_DEV];

  return [...new Set(list)];
}

let appPromise = null;

function bootstrap() {
  const server = express();

  return NestFactory.create(AppModule, new ExpressAdapter(server), {
    bufferLogs: true,
  }).then(async (app) => {
    app.enableCors({ origin: corsOrigins(), credentials: true });
    app.use(helmet({ contentSecurityPolicy: false }));
    app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
    app.useGlobalFilters(
      new HttExceptionfilter(app.get(WINSTON_MODULE_PROVIDER)),
    );
    await app.init();
    return app.getHttpAdapter().getInstance();
  });
}

/*
 * Vercel me-rewrite  "/:path*" -> "/api?path=:path*"  (lihat vercel.json).
 *
 * Kenapa begitu: route fungsi `api/[...path].js` dikompilasi Vercel menjadi
 * pola SATU segmen (^/api/([^/]+)$), sehingga path seperti /auth/login jatuh
 * ke rule "404" bawaan. Karena itu fungsi diarahkan ke route TETAP "/api"
 * dan path aslinya dititipkan sebagai query param `path`, lalu direkonstruksi
 * di sini menjadi path asli yang dilihat Nest.
 */
function normalizeRequestUrl(rawUrl) {
  if (!rawUrl) return '/';

  const parsed = new URL(rawUrl, 'http://internal');
  let path = parsed.pathname;
  const params = parsed.searchParams;
  const titipan = params.get('path');

  if (path === '/api' || path.startsWith('/api/')) {
    // Fungsi dipanggil langsung di route "/api" (dest rewrite).
    path = path === '/api' ? '/' : path.slice(4);
    if (titipan !== null) {
      params.delete('path');
      path = '/' + titipan.replace(/^\/+/, '');
    }
  } else if (titipan !== null) {
    // Rewrite Vercel: path asli + param `path` berisi path yang sama.
    // Hapus hanya bila nilainya memang path request ini, supaya query param
    // asli dari klien tidak ikut terhapus.
    const bersih = titipan.replace(/^\/+/, '');
    if (bersih === path.replace(/^\/+/, '')) {
      params.delete('path');
      path = '/' + bersih;
    }
  }

  if (!path) path = '/';

  const sisa = params.toString();
  return sisa ? `${path}?${sisa}` : path;
}

module.exports = async (req, res) => {
  req.url = normalizeRequestUrl(req.url);

  try {
    if (!appPromise) {
      appPromise = bootstrap().catch((err) => {
        appPromise = null;
        throw err;
      });
    }
    const server = await appPromise;
    return server(req, res);
  } catch (err) {
    const detail = (err && err.message) || String(err);
    console.error('[vercel-entry] bootstrap gagal:', detail);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    return res.end(
      JSON.stringify({ status: 'error', message: 'bootstrap failed', detail }),
    );
  }
};
