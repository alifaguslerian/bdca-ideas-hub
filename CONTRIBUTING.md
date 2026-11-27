# Panduan Kontribusi — BDCA Ideas Hub

Terima kasih sudah ikut mengembangkan **BDCA Ideas Hub** untuk komunitas **Bina Darma Cyber Army (BDCA)**.

## Alur Pengembangan

1. Buat branch baru dari `main` dengan penamaan yang jelas:
   - Fitur baru: `feat/<nama-fitur>` (mis. `feat/export-rapat-csv`)
   - Perbaikan bug: `fix/<nama-bug>` (mis. `fix/mobile-pinch-zoom`)
   - Optimasi / UI: `perf/<scope>` atau `ui/<scope>`
2. Jalankan server development:
   ```bash
   npm install
   npm run dev
   ```
3. Pastikan tidak men-commit file `.env.local` atau kredensial database apa pun.

## Konvensi Commit

Gunakan format **Conventional Commits**:
- `feat(scope): ...` — penambahan fitur baru
- `fix(scope): ...` — perbaikan bug
- `ui(scope): ...` — penyempurnaan tampilan & interaksi
- `perf(scope): ...` — peningkatan performa runtime/build
- `docs(scope): ...` — pembaruan dokumentasi

## Checklist Sebelum Membuat Pull Request

Jalankan seluruh pemeriksaan berikut dan pastikan tidak ada error maupun warning:

```bash
npm run typecheck
npm run lint
npm run build
```

- [ ] Perubahan UI tetap mengikuti identitas visual cerah BDCA dan nyaman di desktop maupun mobile.
- [ ] Endpoint API baru memiliki validasi `zod` dan rate limiting bila bersifat publik.
- [ ] Dokumentasi terkait (`README.md`, `docs/prd.md`, `docs/api.md`) ikut diperbarui jika kontrak fitur berubah.
