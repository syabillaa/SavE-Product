# Panduan Kontributor

## Frontend

- Ruang lingkup dan perilaku frontend mengikuti `apps/web/FRONTEND_SPEC.md`.
- Gunakan React, Tailwind CSS, React Router, serta pola Context/services/data contoh yang sudah ada.
- Semua data frontend saat ini adalah data contoh yang disimpan di localStorage; jangan menyebutnya sebagai data operasional atau API.
- Pertahankan akses berdasarkan role `admin`, `pemilik`, dan `kepala_gudang` melalui `src/auth/permissions.js`.
- Gunakan komponen dan token neumorphism bersama. Kontrol harus punya hover konsisten, ring fokus keyboard yang jelas, tampilan ponsel yang tidak melebar, kontras teks memadai, dan mengikuti `prefers-reduced-motion`.
- Dialog harus dapat ditutup dengan Escape, menjaga fokus keyboard di dalam dialog, lalu mengembalikan fokus ke pemicunya.
- Jangan menambahkan pustaka frontend kecuali yang tercantum dalam spesifikasi. Sebelum memasang dependency, sebutkan perintah `pnpm --filter web add ...`.
- Tinjau diff dan jelaskan cara pemeriksaan di browser untuk setiap perubahan frontend.

## Role dan hak akses

- `admin`: dashboard, barang (tambah, ubah, hapus), supplier (tambah, ubah,
  hapus), barang masuk/keluar (catat, ubah, hapus), scan QR, laporan dan ekspor,
  profil, serta reset data.
- `kepala_gudang`: dashboard, barang (lihat, tambah, ubah, tanpa hapus),
  supplier (lihat saja), barang masuk/keluar (catat, ubah, hapus), scan QR,
  laporan dan ekspor, serta profil. Stok tidak boleh diedit lewat formulir barang;
  barang baru harus dimulai dari stok 0.
- `pemilik`: dashboard, Stok (lihat saja, tanpa QR), laporan dan ekspor, serta
  profil.
- Aturan akses frontend ditetapkan di `apps/web/src/auth/permissions.js`.

## Data

- Frontend memakai data dummy di `apps/web/src/data/dummy.js`. Kategori, satuan,
  dan stok frontend berbeda dari seed database sampai tahap API-1 selesai.

## Status pekerjaan

- Tampilan semua role selesai dan uji login dengan tiga akun sudah dilakukan.
- Data frontend masih memakai lapisan dummy; pekerjaan API berikutnya direncanakan:
  API-0 audit, API-1 seed, API-2 baca barang/supplier, API-3 CRUD barang/supplier,
  API-4 transaksi dengan `db.transaction`, dan API-5 laporan/dashboard/profil.

## Masalah terbuka

- Penggantian password PostgreSQL masih menunggu konfirmasi pengguna.
- `prisma.config.ts` masih perlu diperiksa.
