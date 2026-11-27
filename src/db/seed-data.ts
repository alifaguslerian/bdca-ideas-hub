import type { IdeaCategory, IdeaStatus } from "@/lib/types";

export interface SeedIdea {
  id: string;
  title: string;
  description: string;
  category: IdeaCategory;
  tags: string[];
  authorName: string;
  authorDivision: string;
  status: IdeaStatus;
  upvotesCount: number;
  isPinned: boolean;
  hoursAgo: number;
}

export interface SeedComment {
  id: string;
  ideaId: string;
  authorName: string;
  content: string;
  hoursAgo: number;
}

// Sample seed data for initial BDCA Ideas Hub exploration & development fallback.
export const SEED_IDEAS: SeedIdea[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    title: "Internal CTF Lab Berbasis Docker",
    description:
      "Membangun platform latihan CTF internal khusus anggota BDCA dengan skenario web exploitation, forensics, dan cryptography yang di-reset otomatis tiap pekan. Tujuannya agar anggota baru bisa berlatih secara terstruktur sebelum ikut kompetisi nasional.",
    category: "cyber",
    tags: ["ctf", "security", "infrastructure"],
    authorName: "Raka Pratama",
    authorDivision: "Divisi Cyber · 2023",
    status: "approved",
    upvotesCount: 24,
    isPinned: true,
    hoursAgo: 72,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    title: "Portal Arsip Riset & Write-Up BDCA",
    description:
      "Repositori web terpusat untuk menyimpan write-up CTF, paper review, dan dokumentasi riset anggota BDCA dengan pencarian full-text dan kategori topik. Memudahkan regenerasi ilmu lintas angkatan.",
    category: "dev",
    tags: ["security", "open-source", "knowledge"],
    authorName: "Nadia Kusuma",
    authorDivision: "Software Dev · 2023",
    status: "reviewed",
    upvotesCount: 19,
    isPinned: false,
    hoursAgo: 64,
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    title: "BDCA Security & Dev Mini Hackathon",
    description:
      "Hackathon 24 jam internal lintas divisi: tim campuran Cyber dan Software Dev diminta membangun aplikasi kecil lalu saling melakukan security review di 6 jam terakhir. Melatih kolaborasi secure-by-design.",
    category: "event",
    tags: ["hackathon", "security", "workshop"],
    authorName: "Dimas Arya",
    authorDivision: "Event & Proker · 2022",
    status: "approved",
    upvotesCount: 29,
    isPinned: true,
    hoursAgo: 58,
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    title: "Klinik Code Review & Pair Programming",
    description:
      "Sesi rutin dua mingguan selama 90 menit di mana anggota bisa membawa PR atau proyek kuliah/pribadi untuk dibedah bersama mentor divisi Software Dev, fokus pada clean architecture dan testing.",
    category: "dev",
    tags: ["mentoring", "workshop", "open-source"],
    authorName: "Fajar Hidayat",
    authorDivision: "Software Dev · 2022",
    status: "open",
    upvotesCount: 14,
    isPinned: false,
    hoursAgo: 49,
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    title: "Threat Modeling untuk Proyek Internal",
    description:
      "Standar checklist ringan untuk melakukan threat modeling sebelum merilis web atau bot internal BDCA. Mencegah kebocoran kredensial, salah konfigurasi CORS, dan celah autentikasi dasar.",
    category: "cyber",
    tags: ["security", "infrastructure"],
    authorName: "Salsa Azzahra",
    authorDivision: "Divisi Cyber · 2024",
    status: "reviewed",
    upvotesCount: 16,
    isPinned: false,
    hoursAgo: 42,
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    title: "Bot Discord Pengingat Jadwal & Proker",
    description:
      "Bot Discord internal yang terhubung ke kalender pengurus untuk mengirim pengingat H-3 dan H-1 rapat, deadline delegasi lomba, serta ringkasan notulensi singkat secara otomatis.",
    category: "dev",
    tags: ["automation", "infrastructure"],
    authorName: "Bagas Mahendra",
    authorDivision: "Software Dev · 2024",
    status: "open",
    upvotesCount: 11,
    isPinned: false,
    hoursAgo: 38,
  },
  {
    id: "11111111-1111-4111-8111-111111111107",
    title: "Panduan Brand & Template Slide BDCA",
    description:
      "Menyusun brand guideline resmi berisi palet warna, tipografi, template deck presentasi workshop, dan poster event agar identitas visual BDCA konsisten di semua publikasi kampus.",
    category: "internal",
    tags: ["branding", "knowledge"],
    authorName: "Aulia Rahma",
    authorDivision: "Internal & Media · 2023",
    status: "approved",
    upvotesCount: 17,
    isPinned: false,
    hoursAgo: 33,
  },
  {
    id: "11111111-1111-4111-8111-111111111108",
    title: "Bootcamp Pengenalan Linux & Jaringan",
    description:
      "Seri workshop 3 pertemuan di awal semester khusus mahasiswa baru yang belum terbiasa dengan CLI Linux, SSH, DNS, dan dasar HTTP sebelum masuk materi lanjutan Cyber maupun Backend.",
    category: "event",
    tags: ["workshop", "mentoring", "infrastructure"],
    authorName: "Kevin Santoso",
    authorDivision: "Event & Proker · 2023",
    status: "open",
    upvotesCount: 21,
    isPinned: false,
    hoursAgo: 28,
  },
  {
    id: "11111111-1111-4111-8111-111111111109",
    title: "Program Buddy Angkatan Baru",
    description:
      "Memasangkan setiap anggota baru dengan satu kakak tingkat lintas divisi selama satu semester untuk membantu adaptasi proyek, pemilihan jalur belajar, dan keaktifan organisasi.",
    category: "internal",
    tags: ["mentoring", "community"],
    authorName: "Tari Wulandari",
    authorDivision: "BPH · 2022",
    status: "reviewed",
    upvotesCount: 15,
    isPinned: false,
    hoursAgo: 22,
  },
  {
    id: "11111111-1111-4111-8111-111111111110",
    title: "Honeypot Riset Lalu Lintas Kampus",
    description:
      "Eksperimen riset tim Cyber memasang low-interaction honeypot di lingkungan sandbox terisolasi untuk menganalisis pola pemindaian otomatis dan menyajikan laporan bulanan edukatif.",
    category: "cyber",
    tags: ["ctf", "knowledge"],
    authorName: "Ilham Nugroho",
    authorDivision: "Divisi Cyber · 2023",
    status: "open",
    upvotesCount: 13,
    isPinned: false,
    hoursAgo: 18,
  },
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Showcase Produk Open-Source Akhir Tahun",
    description:
      "Acara demo day terbuka untuk memamerkan seluruh tools, riset, dan aplikasi yang dibangun anggota BDCA selama satu kepengurusan, mengundang alumni serta dosen pembimbing.",
    category: "event",
    tags: ["open-source", "branding", "hackathon"],
    authorName: "Reza Oktavian",
    authorDivision: "Event & Proker · 2023",
    status: "open",
    upvotesCount: 18,
    isPinned: false,
    hoursAgo: 14,
  },
  {
    id: "11111111-1111-4111-8111-111111111112",
    title: "Newsletter Bulanan Aktivitas & Rilis",
    description:
      "Rangkuman bulanan singkat berisi capaian lomba, rilis proyek open-source, artikel pilihan anggota, dan agenda bulan depan agar seluruh anggota tetap terhubung tanpa tenggelam di grup chat.",
    category: "internal",
    tags: ["branding", "community", "automation"],
    authorName: "Citra Lestari",
    authorDivision: "Internal & Media · 2024",
    status: "open",
    upvotesCount: 9,
    isPinned: false,
    hoursAgo: 9,
  },
];

export const SEED_COMMENTS: SeedComment[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    ideaId: "11111111-1111-4111-8111-111111111101",
    authorName: "Nadia Kusuma",
    content:
      "Setuju banget. Kalau butuh bantuan bikin wrapper deploy container per challenge, tim Software Dev bisa ikut kolaborasi.",
    hoursAgo: 50,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    ideaId: "11111111-1111-4111-8111-111111111101",
    authorName: "Dimas Arya",
    content:
      "Bisa sekalian disambungkan dengan jadwal latihan mingguan sebelum seleknas CTF semester depan.",
    hoursAgo: 31,
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    ideaId: "11111111-1111-4111-8111-111111111103",
    authorName: "Raka Pratama",
    content:
      "Format 6 jam terakhir untuk mutual security review ini menarik. Bisa pakai checklist dari ide Threat Modeling juga.",
    hoursAgo: 20,
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    ideaId: "11111111-1111-4111-8111-111111111102",
    authorName: "Aulia Rahma",
    content:
      "Kalau sudah jalan, nanti halaman publiknya bisa diselaraskan dengan brand guideline baru supaya rapi buat portofolio organisasi.",
    hoursAgo: 15,
  },
];
