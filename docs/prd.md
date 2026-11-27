# Product Requirements Document (PRD): BDCA Ideas Hub

| Metadata | Detail | 
| ----- | ----- | 
| **Nama Produk** | BDCA Ideas Hub | 
| **Versi Dokumen** | v1.0 (MVP) | 
| **Status** | Ready for Development | 
| **Target Platform** | Web Application (Desktop & Mobile Responsive) | 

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
| **Pengurus / Admin** | Ketum, BPH, dan Kepala Divisi BDCA | Semua akses anggota + mengubah status ide (`Open`, `Reviewed`, `Approved`, `Archived`), menyematkan (*pin*) ide prioritas, dan moderasi/hapus spam. | 
| **Guest (Opsional)** | Pengunjung umum (jika dibuka secara publik) | *Read-only* (hanya dapat melihat kanvas dan membaca detail ide). | 

## 3. Functional Requirements (Fitur Utama)

### F1. Interactive Wave-Bubble Canvas (Halaman Utama)

* **Visualisasi Node:** Setiap ide direpresentasikan sebagai lingkaran (*bubble*) berisi judul singkat ide. Ukuran diameter bubble bersifat dinamis (skala proporsional berdasarkan jumlah *upvote*).
* **Fisika Gelombang & Obsidian Graph:**
  * Bubble memiliki gerakan mengambang pelan (*ambient wave drift*) menggunakan simulasi gaya (*force simulation*) agar tidak saling bertumpuk (*collision detection*).
  * Bubble dengan **Kategori** atau **Tag** yang sama dihubungkan oleh garis tipis (*edges*) layaknya *Graph View* Obsidian.
* **Kontrol Interaksi Kanvas:**
  * *Pan & Zoom:* User dapat menggeser kanvas dan melakukan *zoom in/out*.
  * *Drag & Hover:* Bubble bisa ditarik (*drag*); saat kursor diarahkan ke salah satu bubble, pergerakannya melambat (*hover dampening*) dan koneksi garis ke bubble terkait ikut menyala (*highlight*).

### F2. Idea Detail Drawer (State Saat Bubble Diklik)

* Mengklik salah satu bubble akan memfokuskan kamera kanvas ke titik tersebut dan membuka *side panel* (desktop) atau *bottom sheet* (mobile).
* **Informasi yang Ditampilkan:**
  * Judul lengkap ide & badge status (`Open`, `Under Review`, `Approved`).
  * Kategori/Divisi & daftar *tags*.
  * Profil pengirim (Nama, Divisi/Angkatan, dan waktu pengiriman).
  * Deskripsi lengkap ide.
  * Tombol interaksi: **Upvote** (beserta counter) dan **Kolom Diskusi/Komentar**.

### F3. Alur Pengiriman Ide (`+ Kirim Ide`)

* Form ringan berbasis modal/drawer tanpa *reload* halaman.
* **Input Fields:**
  1. **Judul Ide** (Wajib, maks. 60 karakter agar teks tetap terbaca rapi di dalam bubble).
  2. **Kategori** (Wajib: `Cyber & Riset`, `Software Dev`, `Event & Proker`, `Internal & Branding`).
  3. **Tags** (Opsional, maks. 3 tag untuk membentuk garis koneksi otomatis antar bubble).
  4. **Identitas Pengirim** (Nama Lengkap & Divisi/Angkatan — atau otomatis terisi jika memakai sistem login).
  5. **Deskripsi Ide** (Wajib, latar belakang singkat dan konsep eksekusi).
* **Feedback Instan:** Setelah di-submit, bubble baru langsung muncul (*spawn*) dengan animasi masuk ke dalam kanvas.

### F4. Filter, Pencarian & Mode Tampilan Alternatif

* **Filter Bar:** Menyaring bubble berdasarkan Kategori atau Status (bubble yang tidak cocok akan meredup/*dimmed* atau tersembunyi).
* **Live Search:** Mencari judul/kata kunci ide dan langsung menyorot bubble terkait di kanvas.
* **View Switcher (Canvas vs. List):** Tombol untuk beralih ke tampilan daftar/tabel standar guna menjaga aksesibilitas di layar HP kecil atau saat pengurus merekap data rapat.

## 4. Non-Functional Requirements

* **Performa Rendering:** Kanvas wajib berjalan stabil di **60 FPS** hingga 150+ *nodes* dengan menggunakan **HTML5 `<canvas>`** (bukan elemen `<div>` DOM terpisah per bubble) yang digerakkan oleh engine fisika seperti `d3-force`.
* **Keamanan & Anti-Spam:** Penerapan *rate limiting* pada endpoint `POST /api/ideas`, validasi input (sanitasi XSS), serta opsi verifikasi ringan (misal token/kode akses internal BDCA) jika tidak menggunakan full OAuth.
* **Responsivitas:** Mendukung *touch gestures* (*pinch-to-zoom*, *tap*, *drag*) pada perangkat mobile.

## 5. Desain Skema Database (PostgreSQL)

```sql
-- Tabel Utama Ide
CREATE TABLE ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(50) NOT NULL, -- 'cyber', 'dev', 'event', 'internal'
  tags TEXT[] DEFAULT '{}',      -- Array tag untuk relasi garis ala Obsidian
  author_name VARCHAR(100) NOT NULL,
  author_division VARCHAR(50),
  status VARCHAR(20) DEFAULT 'open', -- 'open', 'reviewed', 'approved', 'archived'
  upvotes_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabel Tracking Upvote (Mencegah spam vote)
CREATE TABLE idea_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id UUID REFERENCES ideas(id) ON DELETE CASCADE,
  voter_fingerprint VARCHAR(255) NOT NULL, -- Hash session/user ID
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(idea_id, voter_fingerprint)
);

-- Tabel Diskusi / Komentar
CREATE TABLE idea_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id UUID REFERENCES ideas(id) ON DELETE CASCADE,
  author_name VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 6. Spesifikasi API Endpoints (REST)

| Method | Endpoint | Deskripsi | Akses | 
| ----- | ----- | ----- | ----- | 
| `GET` | `/api/ideas` | Mengambil semua daftar ide beserta parameter filter (`?category=...&status=...`) | Public / Member | 
| `POST` | `/api/ideas` | Membuat ide baru dan menyimpannya ke database | Member | 
| `PATCH` | `/api/ideas/[id]` | Mengubah status ide (`open`, `reviewed`, `approved`, `archived`) | Admin | 
| `DELETE` | `/api/ideas/[id]` | Menghapus ide (moderasi spam) | Admin | 
| `POST` | `/api/ideas/[id]/vote` | Melakukan toggle *upvote* pada ide tertentu | Member | 
| `GET` | `/api/ideas/[id]/comments` | Mengambil daftar komentar pada ide tertentu | Public / Member | 
| `POST` | `/api/ideas/[id]/comments` | Menambahkan komentar baru pada ide | Member | 

## 7. Preferensi Tech Stack (Fleksibel)

* **Frontend & UI:** Next.js (App Router) / React + TypeScript + Tailwind CSS.
* **Canvas & Physics Engine:** HTML5 `<canvas>` + `d3-force` (atau library force-graph sejenis) untuk simulasi node, *collision*, dan animasi gelombang.
* **Backend & Database:** PostgreSQL dengan ORM pilihan (Drizzle / Prisma / Supabase client).

## 8. Roadmap Pengerjaan (Saran Tahapan Build)

1. **Fase 1 — Core Canvas & Physics:** Setup project, buat komponen kanvas dengan data *mock* (dummy), integrasikan `d3-force` + animasi gelombang halus, serta interaksi klik/drag/zoom.
2. **Fase 2 — Drawer & Form Input:** Bangun panel detail ide dan form modal kirim ide baru agar alur utama berjalan mulus di frontend.
3. **Fase 3 — Database & API Integration:** Hubungkan ke PostgreSQL, implementasikan endpoint API, fitur *upvote*, dan komentar.
4. **Fase 4 — Polish, Filter & Admin View:** Tambahkan filter kategori, *live search*, tampilan *List View* untuk mobile, serta halaman moderasi pengurus.