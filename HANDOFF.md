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
- `POST/PATCH/DELETE /api/barang` (POST/PATCH: admin, kepala_gudang; DELETE: admin; stok selalu 0 saat dibuat dan tidak bisa diubah; hapus ditolak 409 bila punya riwayat)
- `POST/PATCH/DELETE /api/supplier` (admin saja; hapus ditolak 409 bila dipakai di barang masuk)
- `GET/POST /api/barang-masuk` dan `GET/POST /api/barang-keluar` (admin, kepala_gudang; stok berubah dalam satu `db.transaction`; keluar ditolak 409 bila stok tidak cukup; `userId` dari token)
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

## 3. Keputusan stok minimum

DIPUTUSKAN: batas stok menipis = SATU konstanta `MIN_STOK = 5` untuk semua
barang. Contract.prisma TIDAK diubah (tidak ada kolom stokMinimum). Di frontend,
hapus field `minimumStok` dari form Data Barang dan dari data/services, dan
pakai hanya `MIN_STOK` dari `src/config/stok.js`. Kerjakan ini saat API-2
frontend. Catatan: SRS menyebut stokMinimum; sesuaikan SRS atau jelaskan bahwa
batas dibuat tetap 5.

## 4. Tahap berikutnya (satu per satu)

| Tahap | Isi | Role |
|---|---|---|
| API-3 backend | SELESAI: POST/PATCH/DELETE barang dan supplier | sesuai matriks |
| API-4a backend | SELESAI: GET + POST barang masuk/keluar dengan `db.transaction` | admin, kepala_gudang |
| API-4b backend | SELESAI (setelah tes lolos dan commit): PATCH + DELETE transaksi masuk/keluar (aturan stok di bagian 2). `kodeBarang` transaksi tidak boleh diubah; `userId` pembuat asli tidak berubah. Pakai model terkuat. | admin, kepala_gudang |
| API-1D | BERIKUTNYA: skrip `seed-transaksi.ts` memasukkan riwayat 1 Sep - 2 Des 2026 ke database tanpa mengubah stok (sekali jalan, idempotent, menolak bila tabel transaksi sudah berisi data) | - |
| API-2 frontend | Frontend membaca/menulis barang, supplier, transaksi lewat API (ubah `src/services`, bukan halaman). Ubah `keterangan` null jadi teks kosong; beri awalan BM-/BK- pada id transaksi. | sesuai matriks |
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
- Data tes di database: barang `TES-002` (stok 5) dengan transaksi masuk id 1
  (10), keluar id 1 (4), keluar id 2 (1). Bersihkan lewat endpoint DELETE setelah
  API-4b selesai (hapus transaksi dulu, lalu barang). Jangan hapus lewat pgAdmin.
- Aturan "hapus barang ditolak bila punya riwayat" sudah dites untuk kasus
  tanpa riwayat saja; ulangi setelah ada transaksi nyata.

## 7. Prompt pembuka untuk sesi baru

```
Baca AGENTS.md, apps/web/FRONTEND_SPEC.md, dan HANDOFF.md. Ringkas dalam 5
kalimat posisi pekerjaan dan aturan keras yang berlaku. Jalankan git status
untuk melihat apakah ada perubahan yang belum di-commit. Jangan mengubah apa
pun dan jangan membaca .env. Setelah itu tunggu instruksiku.
```
