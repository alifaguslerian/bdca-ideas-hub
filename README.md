# BDCA Ideas Hub

Papan aspirasi dan pemetaan gagasan interaktif untuk anggota BDCA dengan visualisasi *node-graph* ala Obsidian dan animasi fisika gelombang mengambang (*wave-bubble*) berbasis HTML5 `<canvas>` + `d3-force`.

## Fitur Utama

- **Interactive Wave-Bubble Canvas (60 FPS):** Simulasi `d3-force` dengan *collision detection*, *sine-wave floating*, *hover dampening*, *pan/zoom* (termasuk *pinch-to-zoom* di mobile), drag bubble, garis koneksi otomatis berdasarkan kesamaan tag & kategori, serta fokus kamera halus saat bubble diklik.
- **Idea Detail Drawer:** Side panel (desktop) / bottom sheet (mobile) lengkap dengan deskripsi, tags klik-untuk-filter, daftar ide terhubung, toggle **Upvote**, **Diskusi/Komentar**, serta kontrol **Moderasi Pengurus** (ubah status, pin prioritas, hapus).
- **Modal Kirim Ide:** Validasi judul (maks. 60 karakter), kategori, maks. 3 tag, dan animasi *spawn* langsung di kanvas.
- **Filter, Live Search & List View:** Penyaringan kategori/status, pencarian cepat (shortcut `/`), serta tampilan alternatif **Daftar** yang responsif.
- **Database PostgreSQL + Drizzle ORM + In-Memory Fallback:** Siap langsung dijalankan secara lokal tanpa konfigurasi database, sekaligus siap dihubungkan ke PostgreSQL/Supabase/Neon cukup lewat `DATABASE_URL`.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Jika `DATABASE_URL` belum diisi, aplikasi otomatis berjalan menggunakan *in-memory seed store* berisi 12 ide contoh BDCA.

## Menghubungkan ke PostgreSQL (Lokal / Supabase / Neon)

1. Salin `.env.example` menjadi `.env.local` dan isi `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://user:password@host:5432/bdca_ideas_hub
   ADMIN_ACCESS_CODE=kode-rahasia-pengurus
   VOTER_COOKIE_SECRET=string-acak-panjang
   ```
2. Jalankan migrasi skema (pilih salah satu):
   - Lewat Drizzle: `npm run db:push`
   - Atau jalankan SQL migrasi langsung di `drizzle/0000_init_bdca_ideas_hub.sql`
3. (Opsional) Isi data contoh awal ke PostgreSQL:
   ```bash
   npm run db:seed
   ```

## REST API Endpoints

| Method | Endpoint | Deskripsi |
| ------ | -------- | --------- |
| `GET` | `/api/ideas` | Daftar ide (mendukung `?category=...&status=...&q=...`) |
| `POST` | `/api/ideas` | Membuat ide baru (validasi Zod + rate-limit) |
| `GET` | `/api/ideas/[id]` | Detail satu ide |
| `PATCH` | `/api/ideas/[id]` | Ubah `status` / `isPinned` (butuh header `x-admin-code`) |
| `DELETE` | `/api/ideas/[id]` | Hapus ide (butuh header `x-admin-code`) |
| `POST` | `/api/ideas/[id]/vote` | Toggle upvote atomic berbasis cookie voter `HttpOnly` |
| `GET` | `/api/ideas/[id]/comments` | Daftar komentar pada ide |
| `POST` | `/api/ideas/[id]/comments` | Tambah komentar baru (validasi Zod + rate-limit) |
