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

## Status

- Dashboard, data barang, supplier, profil, transaksi masuk/keluar, pemindaian QR, dan laporan memakai lapisan data contoh frontend.
- Halaman laporan menyediakan filter periode/barang, grafik, ringkasan stok, riwayat transaksi, ekspor CSV, dan cetak.
- Menu laporan tersedia untuk admin, pemilik, dan kepala gudang.
- Pemeriksaan sumber frontend tidak menemukan nama placeholder lama `Stiker Label Vinyl`, `Kartu Nama`, atau `Mug Magic Hitam`.
- Data belum tersambung ke API sebagai bagian pekerjaan frontend ini.
