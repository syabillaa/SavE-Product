# HANDOFF: Posisi Pekerjaan SavE Product

Catatan serah terima untuk alat coding (OpenCode, Codex, dll). Baca bersama
`AGENTS.md` dan `apps/web/FRONTEND_SPEC.md`. Kalau ada pertentangan, tanyakan
dulu ke pengguna. Aturan keras di AGENTS.md (jangan baca `.env`, jangan
`git commit/push`, jangan hapus/restore file, jangan sentuh `migrations/`,
jangan jalankan perintah database tanpa izin) berlaku penuh.

Pengguna masih pemula: jelaskan dalam bahasa Indonesia sederhana, sebutkan
perintah SEBELUM menjalankan, tampilkan diff SEBELUM menyimpan, kerjakan satu
tahap per permintaan, dan berhenti setelah tiap tahap.

## 1. Status sekarang

Frontend (`apps/web`): tampilan semua role selesai dan diuji (admin, pemilik,
kepala_gudang). Data barang, supplier, dan transaksi masih disimpan lokal di
browser lewat `src/services/*.js` (Promise) dan `DataProvider`. Halaman TIDAK
perlu ditulis ulang saat pindah ke API; cukup ganti isi service.

Backend (`packages/database/src`, `node:http`, port 3000):
- `POST /api/auth/login` (publik)
- `GET /api/barang` (admin, pemilik, kepala_gudang)
- `GET /api/supplier` dan `GET /api/supplier/:kodeSupplier` (admin, kepala_gudang)
- `GET /api/users` (admin saja, tanpa password)
- Route tak dikenal membalas 404 JSON. Seed TIDAK lagi dipanggil dari jalur HTTP.
- CORS hanya untuk http://localhost:5173 (method sudah termasuk PUT/PATCH/DELETE).

Database: seed sudah disamakan dengan frontend (12 barang, 5 kategori, 3
supplier). Seed idempotent. Perintah: `pnpm --filter database seed`.

## 2. Keputusan yang sudah diambil

- Stok TIDAK boleh diedit lewat form/endpoint barang. Barang baru mulai dari 0.
  Stok hanya berubah lewat transaksi masuk/keluar.
- Hak akses:
  - admin: tambah/ubah/hapus barang, supplier, barang masuk, barang keluar
  - kepala_gudang: barang (lihat, tambah, ubah, TANPA hapus), supplier (lihat
    saja), barang masuk dan keluar (catat, ubah, hapus)
  - pemilik: hanya lihat barang dan laporan
- Aturan stok transaksi: ubah/hapus MASUK mengurangi stok (tolak bila negatif);
  ubah/hapus KELUAR mengembalikan stok; keluar ditolak bila stok tidak cukup.
  Semuanya dalam satu `db.transaction`.
- Kategori dan satuan stok: Produk Mug (pcs), Kertas (lembar), Tinta (ml),
  Lakban (roll), Pelindung Paket (meter). Stok selalu bilangan bulat.
- Pemetaan data: identitas barang = `kodeBarang`, supplier = `kodeSupplier`.
  ID transaksi di database angka (auto-increment), di frontend berbentuk
  BM-0001/BK-0001: konversi dilakukan di `src/services`. `userId` SELALU diambil
  dari token di server, bukan dari kiriman klien.
- Respons API tidak boleh memuat field password. Harga bertipe Decimal: kirim
  dan terima sebagai string, ubah ke angka di frontend.

## 3. Belum diputuskan

- `minimumStok` per barang. Frontend sudah memakai `item.minimumStok ?? MIN_STOK`
  (MIN_STOK = 5), tetapi contract belum punya kolomnya. Rekomendasi: tambah
  kolom (nilai bawaan 5) karena SRS menyebut stokMinimum. Perubahan contract
  WAJIB izin pengguna: `contract:emit`, lalu `db:update --dry-run` ditampilkan
  dulu. Sampai diputuskan, jangan ubah contract.prisma.

## 4. Tahap berikutnya (satu per satu)

| Tahap | Isi | Role |
|---|---|---|
| API-2 | Data Barang dan Supplier di frontend membaca API (ubah `src/services`, bukan halaman) | sesuai matriks |
| API-3 | POST/PATCH/DELETE barang dan supplier | barang: admin, kepala_gudang (hapus: admin); supplier: admin |
| API-4 | Barang masuk/keluar: GET, POST, PATCH, DELETE dengan `db.transaction` | admin, kepala_gudang |
| API-5 | Dashboard, laporan, profil, kelola user | semua login (profil), admin (user) |

Setiap endpoint WAJIB `verifyToken` + `allowRoles`. Tidak boleh ada endpoint
yang membuka data tanpa token. Jangan menjalankan seed dari kode HTTP.
Tambahkan juga penanganan token kedaluwarsa di frontend (401 -> login ulang).

Disarankan: kerjakan API-2 dan API-3 sekaligus untuk barang dan supplier supaya
halaman tidak setengah lokal setengah API. Jangan campur: satu halaman tidak
boleh membaca dari API sementara halaman transaksi masih mengubah data lokal
untuk barang yang sama.

## 5. Cara menjalankan dan tes

Dua terminal, keduanya tetap terbuka:
1. `pnpm --filter database dev` (harus tampil `Server running at http://localhost:3000`)
2. `pnpm --filter web dev` lalu buka http://localhost:5173

Tes cepat endpoint (PowerShell, token disimpan di variabel, jangan dicetak):

```
$u = "http://localhost:3000"
$admin = (Invoke-RestMethod -Method Post -Uri "$u/api/auth/login" -ContentType "application/json" -Body '{"username":"admin","password":"<lihat akun seed di AGENTS.md>"}').token
Invoke-RestMethod -Uri "$u/api/barang" -Headers @{Authorization="Bearer $admin"}
```

Yang harus dites tiap endpoint baru: berhasil dengan role yang boleh (200),
ditolak role lain (403), ditolak tanpa token (401), alamat tak dikenal (404).

## 6. Masalah terbuka

- Password PostgreSQL pernah terlihat di chat: HARUS diganti pengguna, lalu
  `.env` diperbarui sendiri oleh pengguna (jangan dibaca atau ditampilkan).
- Password akun seed tertulis di source: hanya untuk lokal/dev.
- Folder `migrations/` masih berisi migrasi lama (User/Post): rapikan dengan
  kating sebelum push. Jangan dihapus.
- `git push` belum dilakukan; commit dilakukan sendiri oleh pengguna.
- Repo di OneDrive: penulisan lockfile kadang gagal ("Access is denied"). Kalau
  terjadi, BERHENTI dan lapor.
- Riwayat transaksi 3 bulan (Sep-Des 2026) masih hanya di frontend; baru
  dipindah ke database setelah API-4 selesai.

## 7. Prompt pembuka untuk sesi baru

```
Baca AGENTS.md, apps/web/FRONTEND_SPEC.md, dan HANDOFF.md. Ringkas dalam 5
kalimat posisi pekerjaan dan aturan keras yang berlaku. Jalankan git status
untuk melihat apakah ada perubahan yang belum di-commit. Jangan mengubah apa
pun dan jangan membaca .env. Setelah itu tunggu instruksiku.
```
