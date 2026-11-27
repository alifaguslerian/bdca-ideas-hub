# Arsitektur Teknis — BDCA Ideas Hub

Dokumen ini menjelaskan struktur arsitektur, alur data, desain engine `<canvas>`, serta mekanisme keamanan dan performa pada **BDCA Ideas Hub**.

## 1. Gambaran Umum Sistem

```mermaid
flowchart LR
  User["Browser (Desktop / Mobile)"]
  SSR["Next.js App Router (SSR Page)"]
  Canvas["HTML5 Canvas + d3-force Engine"]
  API["Next.js REST API Routes"]
  Guard["Zod Validation + Rate Limit + Auth"]
  Repo["Unified Repository (src/db/repository.ts)"]
  PG["PostgreSQL (Drizzle ORM + pg)"]
  Mem["In-Memory Seed Store (Fallback)"]

  User --> SSR
  SSR --> Repo
  User <--> Canvas
  User <--> API
  API --> Guard --> Repo
  Repo -->|"DATABASE_URL aktif"| PG
  Repo -->|"DATABASE_URL kosong"| Mem
```

## 2. Layer Data & Dual-Storage Abstraction

Seluruh akses data dipusatkan di [`src/db/repository.ts`](../src/db/repository.ts) agar route handler dan halaman SSR tidak perlu tahu apakah aplikasi sedang terhubung ke PostgreSQL atau *in-memory fallback*:

- **Mode PostgreSQL (`DATABASE_URL` terisi):** Menggunakan connection pool `pg.Pool` singleton yang dibungkus Drizzle ORM ([`src/db/index.ts`](../src/db/index.ts)). Operasi `toggleIdeaVote` dijalankan dalam satu transaksi SQL atomic (`db.transaction`) untuk menjaga konsistensi tabel `idea_votes` dan kolom `ideas.upvotes_count`.
- **Mode In-Memory Fallback (`DATABASE_URL` kosong):** Menggunakan store yang disimpan pada `globalThis.__bdcaMemoryStore` dan diinisialisasi dari [`src/db/seed-data.ts`](../src/db/seed-data.ts) sehingga data tidak hilang saat *hot-reload* selama development lokal.

## 3. Canvas Physics & 60 FPS Rendering Engine

Engine visualisasi dipisah total dari React state render loop ke dalam 3 modul di `src/components/canvas/`:

| Modul | Tanggung Jawab |
| ----- | -------------- |
| `physics.ts` | Simulasi `d3-force` (`forceLink`, `forceManyBody`, `forceX/Y` ke 4 jangkar klaster divisi, `forceCollide`), *sine-wave floating*, *hover dampening*, interpolasi `visualOpacity` & `visualScale`, serta animasi *spawn* dan *click ripple*. |
| `renderer.ts` | Renderer Canvas 2D murni: kurva Bezier untuk edge, 2-pass rendering tanpa alokasi array baru per frame, caching *word-wrap* teks menggunakan `WeakMap`, serta penggantian `ctx.shadowBlur` dengan lingkaran bayangan ringan. |
| `IdeasCanvas.tsx` | Pengelola pointer/touch (*pan*, *drag*, *pinch-to-zoom*), listener `wheel` non-passive, kamera *critically-damped spring* (`stiffness: 120`, `damping: 22`), *auto-fit* saat load & tutup drawer, serta pause RAF otomatis saat tab tidak aktif (`visibilitychange`). |

### Transisi Kamera & Drawer Tanpa Layout Jump
- `IdeaDetailDrawer` dirender sebagai overlay absolut di sisi kanan (desktop) / *bottom sheet* (mobile) dengan animasi GPU `transform` + `opacity`.
- Lebar `<canvas>` tidak berubah saat drawer dibuka/ditutup sehingga tidak memicu `ResizeObserver` atau loncatan koordinat. Kamera otomatis menggeser titik fokus ke tengah area kosong di sebelah kiri drawer (`offsetX = -220px` pada desktop).

## 4. Keamanan & Anti-Spam

- **Validasi & Sanitasi Input ([`src/lib/validation.ts`](../src/lib/validation.ts)):** Semua payload `POST`/`PATCH` dan query string divalidasi dengan skema Zod serta dibersihkan dari tag HTML dan karakter kontrol.
- **Rate Limiting ([`src/lib/rate-limit.ts`](../src/lib/rate-limit.ts)):** *Sliding-window rate limiter* per IP untuk mencegah spam pengiriman ide (`8 req / 10 menit`), vote (`40 req / menit`), dan komentar (`12 req / 5 menit`).
- **Identitas Voter Tanpa Login ([`src/lib/auth.ts`](../src/lib/auth.ts)):** Setiap pengunjung menerima cookie `bdca_voter_id` (`HttpOnly`, `SameSite=Lax`, bertanda tangan HMAC-SHA256). Hash fingerprint digunakan sebagai kunci unik `(idea_id, voter_fingerprint)` untuk mencegah vote ganda.
- **Otorisasi Pengurus:** Endpoint `PATCH` dan `DELETE /api/ideas/[id]` memverifikasi header `x-admin-code` menggunakan `crypto.timingSafeEqual` terhadap `ADMIN_ACCESS_CODE`.

## 5. Optimasi Performa Web

- **SSR Voter State:** [`src/app/page.tsx`](../src/app/page.tsx) membaca cookie voter di server sehingga state `hasVoted` langsung akurat sejak render pertama tanpa request tambahan saat mount.
- **Code-Splitting:** `IdeaDetailDrawer`, `IdeasListView`, `SubmitIdeaModal`, dan `AdminCodeModal` dimuat secara lazy dengan `next/dynamic`.
- **Aset & Header:** Logo disajikan melalui `next/image` (AVIF/WebP), font `Outfit` dan `DM Sans` di-self-host lewat `next/font/google`, serta header keamanan (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) aktif di [`next.config.ts`](../next.config.ts).
