# Commate

**Stop klaim skill. Buktikan dengan commit.**

Commate membantu developer mencari teman tim. Skill kamu dibaca dari repo publik dan commit di GitHub, bukan dari daftar yang kamu isi sendiri. Hasilnya tiga developer yang paling melengkapi kamu, lengkap dengan alasan di balik skornya.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/landing-dark.png">
  <img src="docs/landing-light.png" alt="Halaman depan Commate dengan contoh Top 3 teman tim dan perbandingan skill dua developer" width="1280">
</picture>

## Isi v1

- Mode demo tanpa akun, dengan 15 profil developer fiktif
- Masuk dengan GitHub, dan Commate hanya bisa membaca data publik
- Profil skill dari commit 12 bulan terakhir: bahasa, framework, repo yang menjadi buktinya, dan hari aktif
- WakaTime opsional, yang bisa menaikkan skor skill tetapi tidak pernah menurunkannya
- Top 3 teman tim dengan skor, alasan, dan perbandingan skill, dari kebutuhan yang kamu tulis sendiri atau filter peran dan tech stack
- Tema terang dan gelap, dari layar 320 px sampai desktop, dan semuanya bisa dipakai dengan keyboard saja

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/match-dark.png">
  <img src="docs/match-light.png" alt="Halaman pencarian Commate: kebutuhan ditulis dalam kalimat biasa, hasilnya kandidat dengan skor 90 beserta alasan dan perbandingan skill" width="1280">
</picture>

## Cara skor dihitung

Skor tiap skill, dari 0 sampai 100, datang dari jumlah commit kamu di repo yang memakai skill itu. Skornya cepat naik di awal lalu melandai, supaya satu repo besar tidak menutupi yang lain.

Skor kecocokan menggabungkan tiga hal:

| Bagian         | Bobot | Yang dihitung                                                             |
| -------------- | ----- | ------------------------------------------------------------------------- |
| Melengkapi     | 60%   | Skill kandidat yang belum kamu punya, atau yang buktinya jauh lebih kuat  |
| Sama-sama bisa | 20%   | Skill yang dipakai kalian berdua                                          |
| Aktif          | 20%   | Hari dengan kontribusi dalam 90 hari terakhir, ditambah jam dari WakaTime |

Kalau kamu menulis kebutuhan atau memakai filter, kecocokan dengan kebutuhan itu menentukan setengah dari skor akhir. Commate mencocokkan skill dan peran yang disebut, lalu membandingkan makna kalimatnya dengan profil kandidat lewat embedding. Kalau Workers AI sedang bermasalah, pencocokan skill dan peran tetap jalan.

Rumus lengkapnya ada di [`profile.ts`](packages/shared/src/profile.ts) dan [`match.ts`](packages/shared/src/match.ts).

Skor ini hanya sekuat bukti yang ada di GitHub publik. Repo privat tidak terbaca, jadi skor rendah belum tentu berarti tidak bisa.

## Arsitektur

```mermaid
flowchart LR
  web["apps/web<br/>Next.js, OpenNext"] -->|halaman statis| browser([Browser])
  browser -->|fetch + cookie sesi| api["apps/api<br/>Hono"]
  api --> github["GitHub<br/>OAuth, GraphQL"]
  api --> wakatime["WakaTime<br/>OAuth, statistik bahasa"]
  api --> ai["Workers AI<br/>embedding bge-m3"]
  api --> hyperdrive[Hyperdrive]
  hyperdrive --> neon[("Neon Postgres<br/>pgvector")]
```

| Bagian    | Teknologi                                                                                 |
| --------- | ----------------------------------------------------------------------------------------- |
| Web       | Next.js 16 dan Tailwind CSS 4, dijalankan di Cloudflare Workers dengan OpenNext           |
| API       | Hono di Cloudflare Workers, dengan dokumentasi OpenAPI di `/reference`                    |
| Database  | Neon Postgres dan pgvector lewat Hyperdrive, dengan skema dan migrasi Drizzle             |
| Embedding | Workers AI dengan `bge-m3`, model multibahasa yang mengerti kebutuhan berbahasa Indonesia |
| Repo      | Bun workspaces dan TypeScript                                                             |

Kalau mau membaca kodenya, mulai dari sini:

| Folder                                       | Isi                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------- |
| [`packages/shared/src`](packages/shared/src) | Rumus skor, daftar skill, data demo, dan bentuk data antara API dan web   |
| [`apps/api/src/routes`](apps/api/src/routes) | Endpoint untuk masuk, profil, dan pencarian                               |
| [`apps/api/src/lib`](apps/api/src/lib)       | Sesi, OAuth, enkripsi token, serta klien GitHub, WakaTime, dan Workers AI |
| [`apps/web/src/app`](apps/web/src/app)       | Halaman, dengan komponennya masing-masing                                 |

Beberapa keputusan di baliknya:

- API, web, dan data demo memakai kode skor yang sama dari `packages/shared`. Contoh di halaman depan adalah hasil hitungan sungguhan.
- Semua halaman web statis dan mengambil data langsung dari API, jadi Worker web tidak menyimpan secret apa pun.
- API hanya mengembalikan fakta tentang sebuah hasil. Kalimatnya disusun di web, jadi copy bisa diubah tanpa menyentuh API.

## Keamanan dan privasi

- Masuk dengan GitHub tidak meminta scope apa pun, jadi repo privat tidak bisa dibaca.
- OAuth memakai `state` yang terikat ke browser yang memulainya, ditambah PKCE untuk GitHub.
- Sesi berlaku 7 hari di cookie `httpOnly` dengan prefix `__Host-`. Token GitHub dan WakaTime dienkripsi dengan AES-GCM sebelum masuk database dan tidak pernah dikirim ke browser.
- Pencarian dan pembaruan profil dibatasi 20 kali per menit untuk tiap akun. Mode demo dan proses masuk dibatasi 100 kali per menit untuk tiap alamat IP.
- Halaman web memakai Content Security Policy yang hanya mengizinkan koneksi ke API Commate.
- Nama, foto, serta skill beserta buktinya terlihat oleh pengguna lain yang sudah masuk. Pengunjung mode demo hanya melihat profil fiktif.

Yang belum ada: tombol hapus akun, dan cara mengakhiri sesi di perangkat lain.

## Menjalankan di lokal

Kamu butuh [Bun](https://bun.sh) 1.4+ dan Node.js 22+. Postgres tidak perlu dipasang, karena `db:local` menjalankannya di dalam proses Bun.

```bash
git clone https://github.com/HapisHanipudin/commate.git
cd commate
bun install
cp apps/api/.dev.vars.example apps/api/.dev.vars
bunx wrangler login
```

Login Wrangler cukup sekali. Workers AI selalu jalan di Cloudflare, juga saat development. Kalau akun Cloudflare kamu lebih dari satu, tulis `CLOUDFLARE_ACCOUNT_ID=<ID akun>` di `apps/api/.env`, karena `bun run dev` tidak bisa menanyakannya.

Nyalakan database di terminal pertama:

```bash
cd apps/api
bun run db:local
```

Isi database lalu jalankan aplikasinya di terminal kedua:

```bash
cd apps/api
bun run db:migrate
bun run db:seed
cd ../..
bun run dev
```

Buka http://localhost:3000 dan pilih "Coba mode demo". API ada di http://localhost:8787.

Tanpa akun Cloudflare, ganti `bun run dev` dengan `bun run dev:api --local` dan `bun run dev:web` di dua terminal. Pencarian tetap jalan, hanya tanpa perbandingan makna kalimat.

### Env var

Semua isian lokal ada di `apps/api/.dev.vars`. Nilai dari `.dev.vars.example` sudah cukup untuk mode demo.

| Nama                                              | Kapan diperlukan          | Isi                                                                                                  |
| ------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                                      | Selalu                    | String acak minimal 32 karakter, untuk menandatangani sesi dan mengenkripsi token OAuth              |
| `WEB_URL`                                         | Selalu                    | Alamat web, tujuan redirect setelah login                                                            |
| `NEON_DATABASE_URL`                               | Migrasi, seed, dan studio | URL Postgres. Worker tidak membacanya, karena koneksinya lewat Hyperdrive                            |
| `GITHUB_CLIENT_ID` dan `GITHUB_CLIENT_SECRET`     | Masuk dengan GitHub       | GitHub OAuth App dengan callback `http://localhost:8787/api/auth/github/callback`                    |
| `WAKATIME_CLIENT_ID` dan `WAKATIME_CLIENT_SECRET` | Hubungkan WakaTime        | WakaTime OAuth App dengan redirect URI `http://localhost:8787/api/auth/wakatime/callback`            |
| `CORS_ORIGINS`                                    | Opsional                  | Alamat web lain yang boleh memakai API, dipisah koma                                                 |
| `NEXT_PUBLIC_API_URL`                             | Opsional, saat build web  | Alamat API. Tanpa ini, development memakai `http://localhost:8787` dan produksi memakai API produksi |

### Pengecekan

```bash
bun run typecheck
bun run lint
bun run test
bun run build
```

Tes API menjalankan migrasi yang sama dengan produksi di Postgres sementara (PGlite). Hanya GitHub, WakaTime, dan Workers AI yang ditiru. Tes web merender halaman di DOM tiruan dan memeriksa keadaan yang jarang terlihat: hasil kosong, permintaan gagal, sesi habis, WakaTime gagal, dan nama yang sangat panjang.

Setelah mengubah `schema.ts`, buat migrasinya dengan `bun run db:generate` di `apps/api`. Setelah mengubah data demo, perbarui embedding-nya dengan `bun run db:embed`.

## Deploy

Kedua aplikasi berjalan sebagai Cloudflare Worker.

- API ikut ter-deploy setiap kali `master` berubah, lewat Workers Builds. Migrasi database dijalankan GitHub Actions dari `db-migrate.yml`.
- Web di-deploy dengan `bun run deploy:web`.
- Secret diisi dengan `bunx wrangler secret put <NAMA>` di `apps/api`, bukan di `wrangler.jsonc`. Callback OAuth produksi memakai jalur yang sama di domain API.
- Cache query Hyperdrive harus mati, karena profil dibaca tepat setelah ditulis: `bunx wrangler hyperdrive update <ID> --caching-disabled`.
- Profil demo di database produksi diisi sekali dengan `NEON_DATABASE_URL=<URL> bun run db:seed` di `apps/api`.

## Kredit dan hak cipta

Commate pertama kali dibuat Team NPD (Apiz, Dasril, dan Ahyan) untuk TechSprint Innovation Cup 2026.

© 2026, semua hak dilindungi (all rights reserved). Repo ini dibuka sebagai portofolio pribadi dan tidak memberi izin untuk memakai, mengubah, atau menyebarkan kodenya.
