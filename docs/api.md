# Referensi REST API — BDCA Ideas Hub

Base URL lokal: `http://localhost:3000`

Seluruh response menggunakan format JSON (`application/json`).

---

## 1. Ambil Daftar Ide

`GET /api/ideas`

### Query Parameters (Opsional)
| Parameter | Nilai | Deskripsi |
| --------- | ----- | --------- |
| `category` | `cyber` \| `dev` \| `event` \| `internal` \| `all` | Filter berdasarkan kategori divisi |
| `status` | `open` \| `reviewed` \| `approved` \| `archived` \| `all` | Filter berdasarkan status ide |
| `q` | `string` (maks. 100 char) | Pencarian pada judul, deskripsi, tag, dan nama pengirim |

### Contoh Response (`200 OK`)
```json
{
  "ideas": [
    {
      "id": "11111111-1111-4111-8111-111111111101",
      "title": "Internal CTF Lab Berbasis Docker",
      "description": "Membangun platform latihan CTF internal khusus anggota BDCA...",
      "category": "cyber",
      "tags": ["ctf", "security", "infrastructure"],
      "authorName": "Raka Pratama",
      "authorDivision": "Divisi Cyber · 2023",
      "status": "approved",
      "upvotesCount": 24,
      "isPinned": true,
      "commentsCount": 2,
      "hasVoted": false,
      "createdAt": "2026-11-24T03:00:00.000Z"
    }
  ],
  "meta": {
    "total": 12,
    "storageMode": "memory"
  }
}
```

---

## 2. Kirim Ide Baru

`POST /api/ideas`  
**Rate Limit:** 8 permintaan per 10 menit per IP (`429 Too Many Requests` jika melebihi batas).

### Request Body
```json
{
  "title": "Klinik Code Review Mingguan BDCA",
  "description": "Sesi rutin dua mingguan untuk membedah PR dan proyek anggota bersama mentor divisi Software Dev.",
  "category": "dev",
  "tags": ["mentoring", "workshop"],
  "authorName": "Nadia Kusuma",
  "authorDivision": "Software Dev · 2023"
}
```

### Aturan Validasi
- `title`: wajib, 4–60 karakter.
- `description`: wajib, 12–2000 karakter.
- `category`: wajib, salah satu dari `cyber`, `dev`, `event`, `internal`.
- `tags`: opsional, maks. 3 tag (dinormalisasi ke huruf kecil & tanpa duplikat).
- `authorName`: wajib, 2–100 karakter.
- `authorDivision`: opsional, maks. 50 karakter.

### Response
- `201 Created`: `{ "idea": { ... }, "meta": { "storageMode": "postgres" | "memory" } }`
- `400 Bad Request`: `{ "error": "...", "details": { ... } }`
- `429 Too Many Requests`: disertai header `Retry-After`.

---

## 3. Detail, Moderasi & Hapus Ide

### Ambil Detail Satu Ide
`GET /api/ideas/:id` → `200 OK` (`{ "idea": { ... } }`) atau `404 Not Found`.

### Ubah Status / Pin Prioritas (Admin Only)
`PATCH /api/ideas/:id`  
**Header Wajib:** `x-admin-code: <ADMIN_ACCESS_CODE>`

```json
{
  "status": "approved",
  "isPinned": true
}
```
- `200 OK`: `{ "idea": { ... } }`
- `403 Forbidden`: jika `x-admin-code` kosong atau tidak cocok.

### Hapus Ide (Admin Only)
`DELETE /api/ideas/:id`  
**Header Wajib:** `x-admin-code: <ADMIN_ACCESS_CODE>`

- `200 OK`: `{ "deleted": true, "id": "..." }`
- `403 Forbidden`: jika `x-admin-code` tidak valid.

---

## 4. Toggle Upvote Ide

`POST /api/ideas/:id/vote`  
**Rate Limit:** 40 permintaan per menit per IP.

Memakai cookie `bdca_voter_id` (`HttpOnly`) yang otomatis dibuat server jika belum ada. Memanggil endpoint ini dua kali dengan sesi yang sama akan men-toggle vote (`+1` lalu `-1`).

### Response (`200 OK`)
```json
{
  "ideaId": "11111111-1111-4111-8111-111111111101",
  "upvotesCount": 25,
  "hasVoted": true
}
```

---

## 5. Komentar / Diskusi Ide

### Ambil Daftar Komentar
`GET /api/ideas/:id/comments`
```json
{
  "comments": [
    {
      "id": "22222222-2222-4222-8222-222222222201",
      "ideaId": "11111111-1111-4111-8111-111111111101",
      "authorName": "Nadia Kusuma",
      "content": "Setuju banget, tim Software Dev siap ikut kolaborasi.",
      "createdAt": "2026-11-25T05:00:00.000Z"
    }
  ]
}
```

### Tambah Komentar Baru
`POST /api/ideas/:id/comments`  
**Rate Limit:** 12 permintaan per 5 menit per IP.

```json
{
  "authorName": "Dimas Arya",
  "content": "Bisa disambungkan dengan jadwal latihan mingguan CTF."
}
```
- `201 Created`: `{ "comment": { ... } }`
