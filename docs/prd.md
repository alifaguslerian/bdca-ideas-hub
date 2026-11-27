# Product Requirements Document (PRD): BDCA Ideas Hub

| Metadata | Detail |
| ----- | ----- |
| **Nama Produk** | BDCA Ideas Hub |
| **Versi Dokumen** | v1.1 (Synced with MVP Implementation) |
| **Status** | Implemented (MVP Ready) |
| **Target Platform** | Web Application (Desktop & Mobile Responsive) |
| **Organisasi** | Bina Darma Cyber Army (BDCA) — Universitas Bina Darma |

## 1. Overview & Latar Belakang

* **Masalah:** Aspirasi, ide program kerja, proyek riset, maupun inovasi internal dari anggota BDCA sering kali tercecer di grup chat, sulit dilacak kembali, dan tidak terlihat keterkaitan antar gagasannya.
* **Solusi:** Membangun papan aspirasi interaktif berbasis web dengan visualisasi *node-graph* ala **Obsidian** yang dipadukan dengan animasi fisika gelombang mengambang (*floating wave bubbles*). Setiap ide tampil sebagai gelembung interaktif yang bergerak organik dan saling terhubung berdasarkan topik atau kategori.
* **Tujuan Utama (MVP):**
  1. Menyediakan wadah penyampaian ide yang menarik dan tidak kaku bagi seluruh anggota BDCA.
  2. Memetakan keterkaitan antar ide secara visual.
  3. Memfasilitasi validasi awal ide melalui fitur dukungan (*upvote*) dan diskusi sebelum dibawa ke rapat pengurus.

## 2. Target Pengguna & Hak Akses

| Role | Deskripsi | Hak Akses Utama |
| ----- | ----- | ----- |
| **Anggota / Contributor** | Mahasiswa anggota aktif atau peserta kegiatan BDCA | Mengeksplorasi kanvas ide, mengirim ide baru, melakukan *upvote*, dan menambahkan komentar. |
| **Pengurus / Admin** | Ketum, BPH, dan Kepala Divisi BDCA | Semua akses anggota + mengubah status ide (`Open`, `Under Review`, `Approved`, `Archived`), menyematkan (*pin*) ide prioritas, dan moderasi/hapus spam menggunakan `ADMIN_ACCESS_CODE`. |
| **Guest** | Pengunjung umum | *Read-only* untuk melihat kanvas, daftar ide, dan membaca detail serta diskusi. |

## 3. Functional Requirements (Fitur Utama)

### F1. Interactive Wave-Bubble Canvas (Halaman Utama)

* **Visualisasi Node:** Setiap ide direpresentasikan sebagai lingkaran (*bubble*) berisi judul singkat ide dan counter upvote. Ukuran diameter bubble bersifat dinamis (proporsional terhadap jumlah *upvote* dan status *pin*).
* **Fisika Gelombang & Graph Relasi:**
  * Bubble bergerak mengambang lembut (*sine-wave floating*) dengan `d3-force` *collision detection* dan pengelompokan klaster 4 divisi.
  * Bubble dengan **Tag** atau **Kategori** yang sama dihubungkan oleh garis kurva Bezier tipis; saat hover/klik, koneksi terkait menyala beserta label `#tag`.
* **Kontrol Interaksi Kanvas:**
  * *Pan & Zoom:* Geser bebas, *wheel zoom* halus, *pinch-to-zoom* di mobile, tombol kontrol zoom, tombol *Fit*, dan toggle label klaster.
  * *Drag & Hover:* Bubble bisa ditarik (*drag*); saat kursor diarahkan ke bubble, pergerakannya melambat (*hover dampening*) dan muncul preview singkat.
  * *Smooth Focus Transition:* Kamera *critically-damped spring* meluncur mulus dari posisi *Fit* ke bubble yang diklik, berpindah halus antar bubble, dan kembali ke *Fit* saat drawer ditutup.

### F2. Idea Detail Drawer (State Saat Bubble Diklik)

* Mengklik bubble memfokuskan kamera dan membuka *overlay side panel* (desktop) atau *bottom sheet* (mobile) tanpa menyebabkan loncatan resize kanvas.
* **Informasi yang Ditampilkan:**
  * Judul lengkap ide, badge kategori, badge status (`Open`, `Under Review`, `Approved`, `Archived`), dan penanda *Prioritas* jika disematkan.
  * Identitas pengirim (Nama, Divisi/Angkatan, waktu relatif).
  * Deskripsi lengkap & daftar *tags* (klik untuk memfilter).
  * Tombol **Dukung (Upvote)** dengan counter live.
  * Daftar **Ide Terkait** yang terhubung di graph (klik untuk langsung berpindah ke bubble tersebut).
  * Kolom **Diskusi/Komentar** dan panel **Moderasi Pengurus** (jika Mode Pengurus aktif).

### F3. Alur Pengiriman Ide (`+ Kirim Ide`)

* Form modal ringkas dengan *sticky footer* tanpa reload halaman.
* **Input Fields:**
  1. **Judul Ide** (Wajib, 4–60 karakter).
  2. **Deskripsi** (Wajib, 12–2000 karakter).
  3. **Kategori** (Wajib: `Cyber & Riset`, `Software Dev`, `Event & Proker`, `Internal & Branding`).
  4. **Nama Pengirim** (Wajib) & **Divisi / Angkatan** (Opsional).
  5. **Tag** (Opsional, maks. 3 tag dengan saran cepat dari tag aktif).
* **Feedback Instan:** Bubble baru langsung *spawn* ke kanvas dengan animasi masuk dan fokus kamera otomatis.

### F4. Filter, Pencarian & Mode Daftar Alternatif

* **Sidebar Filter:** Menyaring ide berdasarkan **Kategori** dan **Status** beserta jumlah real tiap kategori/status.
* **Live Search:** Pencarian cepat berdasarkan judul, deskripsi, tag, atau nama pengirim (bubble yang tidak cocok otomatis meredup di kanvas).
* **Mode Daftar Ide:** Tampilan kartu terpisah dengan tombol upvote vertikal di kiri, sorting (*Populer*, *Terbaru*, *Diskusi*), dan toggle *Grup Status*.

## 4. Non-Functional Requirements

* **Performa Rendering & Web Vitals:** Kanvas HTML5 `<canvas>` 60 FPS tanpa `ctx.shadowBlur` berat, caching *text wrapping* (`WeakMap`), pause otomatis saat tab tidak aktif, SSR untuk data awal, *code-splitting* (`next/dynamic`) untuk modal/drawer, dan `next/image` (AVIF/WebP).
* **Keamanan & Anti-Spam:** Validasi ketat dengan `zod`, sanitasi teks polos (anti-XSS), *sliding-window rate limiter* pada endpoint `POST`, cookie voter `HttpOnly` bertanda tangan HMAC, verifikasi `ADMIN_ACCESS_CODE` berbasis *timing-safe comparison*, dan HTTP security headers.
* **Identitas Visual & Aksesibilitas:** Selaras dengan palet cerah biru-es dan biru royal resmi `bidarcyberarmy.org`, tipografi `Outfit` + `DM Sans`, kontras teks memenuhi WCAG AA, dukungan keyboard & `prefers-reduced-motion`.

## 5. Desain Skema Database (PostgreSQL)

Diimplementasikan melalui Drizzle ORM ([`src/db/schema.ts`](../src/db/schema.ts)) dan migrasi SQL ([`drizzle/0000_init_bdca_ideas_hub.sql`](../drizzle/0000_init_bdca_ideas_hub.sql)):

```sql
CREATE TABLE ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('cyber', 'dev', 'event', 'internal')),
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  author_name VARCHAR(100) NOT NULL,
  author_division VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'approved', 'archived')),
  upvotes_count INT NOT NULL DEFAULT 0 CHECK (upvotes_count >= 0),
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE idea_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  voter_fingerprint VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(idea_id, voter_fingerprint)
);

CREATE TABLE idea_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  author_name VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
```

## 6. Spesifikasi API Endpoints (REST)

Detail lengkap tersedia di [`docs/api.md`](api.md).

| Method | Endpoint | Deskripsi | Akses |
| ----- | ----- | ----- | ----- |
| `GET` | `/api/ideas` | Daftar ide dengan filter opsional (`?category=&status=&q=`) | Public / Member |
| `POST` | `/api/ideas` | Membuat ide baru (validasi Zod + rate limit) | Member |
| `GET` | `/api/ideas/[id]` | Mengambil detail satu ide | Public / Member |
| `PATCH` | `/api/ideas/[id]` | Mengubah `status` dan/atau `isPinned` | Admin (`x-admin-code`) |
| `DELETE` | `/api/ideas/[id]` | Menghapus ide (moderasi spam) | Admin (`x-admin-code`) |
| `POST` | `/api/ideas/[id]/vote` | Toggle *upvote* atomic berbasis cookie voter | Member |
| `GET` | `/api/ideas/[id]/comments` | Mengambil daftar komentar pada ide | Public / Member |
| `POST` | `/api/ideas/[id]/comments` | Menambahkan komentar baru (validasi + rate limit) | Member |

## 7. Tech Stack Terpilih

* **Frontend & UI:** Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS v4, `lucide-react`, Google Fonts (`Outfit` + `DM Sans`).
* **Canvas & Physics Engine:** HTML5 `<canvas>` 2D + `d3-force`.
* **Backend & Database:** Next.js Route Handlers, PostgreSQL, Drizzle ORM (`drizzle-orm` + `pg` + `drizzle-kit`), `zod`, plus *in-memory seed fallback* otomatis saat `DATABASE_URL` belum diatur.

## 8. Status Roadmap Pengerjaan

- [x] **Fase 1 — Core Canvas & Physics:** Setup Next.js, engine `d3-force`, klaster 4 divisi, *sine-wave floating*, *hover dampening*, drag, pan/zoom, dan transisi kamera spring.
- [x] **Fase 2 — Drawer & Form Input:** Panel detail ide responsif, daftar ide terkait, dan modal kirim ide dengan animasi *spawn*.
- [x] **Fase 3 — Database & API Integration:** Skema Drizzle ORM, migrasi SQL, seeding, fallback in-memory, REST API lengkap, toggle upvote atomic, dan diskusi komentar.
- [x] **Fase 4 — Polish, Filter, Admin & Performance:** Tema resmi cerah BDCA + logo resmi, sidebar filter & live search, mode Daftar Ide, moderasi pengurus, optimasi Canvas 60 FPS, SSR, SEO, dan WCAG AA.
