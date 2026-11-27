<div align="center">
  <img src="public/images/bdca-logo-full.jpg" alt="Bina Darma Cyber Army" width="320" />

  <h1>BDCA Ideas Hub</h1>

  <p>
    <strong>Papan aspirasi & pemetaan gagasan interaktif untuk anggota Bina Darma Cyber Army (BDCA)</strong><br />
    Visualisasi <em>node-graph</em> ala Obsidian dipadukan dengan fisika <em>floating wave-bubbles</em> 60 FPS.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-15-0E2957?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/TypeScript-5-1151D8?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-1889F4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/d3--force-Canvas_2D-0D9488?style=flat-square" alt="d3-force Canvas" />
    <img src="https://img.shields.io/badge/PostgreSQL-Drizzle_ORM-214880?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL Drizzle ORM" />
  </p>
</div>

---

## Pratinjau Aplikasi

### Kanvas Interaktif Wave-Bubble (Overview)
<p align="center">
  <img src="docs/assets/preview-canvas-overview.jpg" alt="Kanvas Interaktif BDCA Ideas Hub" width="100%" />
</p>

### Fokus Bubble, Detail Drawer, Daftar Ide & Modal Kirim Ide
<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/preview-canvas-drawer.jpg" alt="Detail Drawer & Fokus Kamera" width="100%" />
      <p align="center"><sub><strong>Fokus Kamera & Detail Drawer</strong> — Klik bubble untuk meluncur halus, melihat relasi tag, upvote, dan diskusi.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/preview-list-view.jpg" alt="Tampilan Daftar Ide" width="100%" />
      <p align="center"><sub><strong>Mode Daftar & Rekap</strong> — Kartu terstruktur dengan tombol upvote cepat, sorting populer/terbaru, dan pengelompokan status.</sub></p>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/assets/preview-submit-modal.jpg" alt="Modal Kirim Ide Baru" width="68%" />
      <p align="center"><sub><strong>Modal Kirim Ide</strong> — Form ringan dengan validasi judul maks. 60 karakter, kategori divisi, dan tag koneksi otomatis.</sub></p>
    </td>
  </tr>
</table>

---

## Fitur Utama

- **Interactive Wave-Bubble Canvas (60 FPS):** Simulasi fisika `d3-force` di atas HTML5 `<canvas>` dengan *collision detection*, klaster 4 divisi, *sine-wave floating*, *hover dampening*, garis kurva Bezier berdasarkan kesamaan tag & kategori, *pan/zoom* (termasuk *pinch-to-zoom* mobile), serta kamera *critically-damped spring* yang meluncur mulus dari tampilan Fit ke bubble yang diklik.
- **Idea Detail Drawer & Diskusi:** Panel samping (desktop) / *bottom sheet* (mobile) berisi deskripsi lengkap, daftar ide terkait, toggle **Upvote** berbasis cookie voter `HttpOnly`, dan kolom **Diskusi/Komentar**.
- **Mode Pengurus (Admin Moderation):** Perlindungan kode akses (`ADMIN_ACCESS_CODE`) untuk mengubah status ide (`Open`, `Under Review`, `Approved`, `Archived`), menyematkan (*pin*) ide prioritas, dan moderasi hapus spam.
- **Filter, Live Search & Daftar Ide:** Sidebar filter berdasarkan Kategori Divisi & Status, pencarian instan, serta mode alternatif **Daftar Ide** yang nyaman untuk rekap rapat pengurus maupun layar mobile.
- **PostgreSQL (Drizzle ORM) + In-Memory Seed Fallback:** Bisa langsung dijalankan secara lokal tanpa konfigurasi database terlebih dahulu, dan siap beralih ke PostgreSQL/Supabase/Neon cukup lewat satu `DATABASE_URL` tanpa mengubah kode.

---

## Struktur Proyek

```text
BDCA IDEA/
├── docs/
│   ├── assets/                        # Screenshot UI untuk dokumentasi
│   ├── prd.md                         # Product Requirements Document (v1.0)
│   ├── architecture.md                # Arsitektur teknis, canvas engine & keamanan
│   └── api.md                         # Referensi lengkap REST API endpoints
├── drizzle/
│   └── 0000_init_bdca_ideas_hub.sql   # Migrasi SQL PostgreSQL siap pakai
├── public/
│   └── images/                        # Logo resmi Bina Darma Cyber Army
├── src/
│   ├── app/
│   │   ├── api/ideas/                 # REST API routes (ideas, [id], vote, comments)
│   │   ├── globals.css                # Design tokens BDCA (Outfit + DM Sans)
│   │   ├── layout.tsx                 # Root layout, font & metadata SEO
│   │   ├── page.tsx                   # Server Component (SSR initial ideas)
│   │   └── robots.ts                  # Konfigurasi robots.txt
│   ├── components/
│   │   ├── canvas/                    # physics.ts (d3-force), renderer.ts, IdeasCanvas.tsx
│   │   ├── ideas/                     # Sidebar, TopControlBar, Drawer, ListView, Modals
│   │   └── ui/                        # CategoryBadge & StatusBadge
│   ├── db/                            # Drizzle client, schema, repository & seed
│   └── lib/                           # Zod validation, rate-limit, auth, constants, types
├── CONTRIBUTING.md
├── drizzle.config.ts
├── next.config.ts
└── .env.example
```

---

## Menjalankan Secara Lokal

### 1. Instalasi & Jalankan Langsung (Tanpa Setup DB)

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Jika `DATABASE_URL` belum diisi, aplikasi otomatis berjalan menggunakan *in-memory seed store* berisi 12 ide contoh BDCA agar kanvas dan seluruh fitur bisa langsung dicoba.

### 2. Menghubungkan ke PostgreSQL (Lokal / Supabase / Neon)

1. Salin `.env.example` menjadi `.env.local`:
   ```env
   DATABASE_URL=postgresql://user:password@host:5432/bdca_ideas_hub
   ADMIN_ACCESS_CODE=kode-rahasia-pengurus-bdca
   VOTER_COOKIE_SECRET=string-acak-panjang-minimal-32-karakter
   ```
2. Terapkan skema database (pilih salah satu):
   - Via Drizzle Kit: `npm run db:push`
   - Atau jalankan SQL langsung di PostgreSQL / Supabase SQL Editor: [`drizzle/0000_init_bdca_ideas_hub.sql`](drizzle/0000_init_bdca_ideas_hub.sql)
3. *(Opsional)* Isi data awal ke PostgreSQL:
   ```bash
   npm run db:seed
   ```

### 3. Build & Mode Produksi

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Mode Pengurus (Admin)

Klik tombol **Mode Pengurus** di bagian bawah sidebar lalu masukkan `ADMIN_ACCESS_CODE`:
- Default lokal (jika `.env.local` belum diatur): `bdca-admin-2026`
- Di produksi (Vercel/server): atur lewat Environment Variable `ADMIN_ACCESS_CODE`.

---

## Shortcut Keyboard

| Tombol | Aksi |
| ------ | ---- |
| `/` | Fokus ke kolom pencarian |
| `C` | Buka modal **Kirim Ide Baru** |
| `1` / `2` | Beralih antara **Kanvas Ide** dan **Daftar Ide** |
| `R` | Reset & tengahkan kamera ke seluruh graph (*Fit*) |
| `Esc` | Tutup drawer detail atau modal aktif |

---

## Dokumentasi Lengkap

- **[Product Requirements Document (`docs/prd.md`)](docs/prd.md)** — Latar belakang, role pengguna, kebutuhan fungsional, skema database, dan status roadmap.
- **[Arsitektur & Performa (`docs/architecture.md`)](docs/architecture.md)** — Alur sistem, optimasi Canvas 60 FPS, fisika kamera spring, dan lapisan keamanan.
- **[Referensi REST API (`docs/api.md`)](docs/api.md)** — Detail kontrak endpoint, payload JSON, validasi, rate limit, dan contoh `curl`.
- **[Panduan Kontribusi (`CONTRIBUTING.md`)](CONTRIBUTING.md)** — Alur branch, format commit, dan checklist sebelum PR untuk anggota BDCA.

---

<p align="center">
  Dibangun untuk <strong>Bina Darma Cyber Army (BDCA)</strong> · Universitas Bina Darma
</p>
