# RP Chat Backend — Fantasia Web

API roleplay chat: karakter, sesi percakapan, dan riwayat pesan. Dibangun dengan **NestJS + PostgreSQL**, memanggil penyedia LLM yang kompatibel dengan API OpenAI.

## Demo live

| Bagian | URL |
| --- | --- |
| Frontend (Vercel) | https://rp-chat-frontend.vercel.app/ |
| Backend (Vercel) | https://rp-chat-backend.vercel.app — health check: `GET /health` |
| Halaman portofolio | https://badruti94.github.io/ |

Backend demo aktif (tidak ikut tidur seperti dua proyek lain), tetapi environment-nya diisi
lewat dashboard hosting, bukan dari repo ini. `GET /` membalas `500` karena memang tidak ada
route root — pakai `/health`, `/characters`, atau `/api-docs`.


## Fitur

- **Karakter** — list, detail, create (validasi input), update, delete
- **Chat** — buat sesi per karakter, daftar sesi, detail sesi
- **Pesan** — kirim pesan, ambil riwayat, dan minta balasan model (`POST /chats/:id/reply`)
- **Memori karakter** — simpan dan ambil catatan memori per chat
- **Prompt gambar** — `POST /chats/:id/image-prompt`
- **`GET /models`** — daftar model yang tersedia di gateway LLM
- **`GET /health`** — health check
- **Swagger** di `/api-docs`
- Logging **Winston** dan exception filter global

## Struktur kode

Pemisahan lapisan (clean architecture):

```text
src/
├── Domains/          # entity & abstraksi repository
├── Aplications/      # dto, use case, service
├── Infrastructures/  # module, entity TypeORM, repository, service, http
├── Interfaces/       # controller, pipe, validasi
└── Commons/          # filter & interface bersama
```

Skema database ada di `tables-ddl.sql` (karakter, chat, pesan) dan data contoh karakter di
`seed-characters.sql`. Folder `data/` berisi contoh transkrip karakter untuk diimpor.

## Menjalankan

```bash
npm install
cp sample.env .env          # isi DB_* dan kredensial gateway LLM
psql -f tables-ddl.sql      # buat skema
psql -f seed-characters.sql # (opsional) data contoh
npm run start:dev
```

- API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api-docs`
- Contoh request siap pakai: `test.http`

## Environment

| Variabel | Keterangan |
|---|---|
| `PORT` | port API (default 3000) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | koneksi PostgreSQL |
| `NINEROUTER_BASE` | base URL gateway LLM kompatibel OpenAI |
| `MODEL_ID` | model default untuk balasan chat |
| `NINEROUTER_API_KEY` | kunci gateway LLM |

> Proyek portofolio/belajar, bukan sistem produksi.