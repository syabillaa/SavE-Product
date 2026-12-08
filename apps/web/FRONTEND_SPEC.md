# FRONTEND_SPEC: Tampilan dan Fungsi Frontend SavE Product

Dokumen ini adalah sumber kebenaran untuk pekerjaan di `apps/web`. Baca bersama `AGENTS.md`.
Kalau bertentangan dengan AGENTS.md soal frontend, ikuti dokumen ini dan tanyakan dulu.

## 0. Ruang lingkup

- Tahap frontend hanya mengubah `apps/web`. Tahap API memperluas ruang lingkup
  ke `packages/database/src`. Jangan ubah `.env`, `migrations`, atau
  `contract.prisma` tanpa izin.
- Belum menyambung ke API. Semua data memakai data dummy lewat lapisan data (bagian 6) yang
  nanti mudah diganti ke `GET /api/barang` dan endpoint lain.
- Logika login yang sudah ada (POST /api/auth/login, localStorage token/role/nama) JANGAN diubah;
  hanya ditambah animasi transisi.
- Bahasa antarmuka: Indonesia, ramah dan santai tapi tetap jelas (mis. "Stok tinggal 3, yuk restock").
  Tanpa emoji berlebihan (maksimal satu di sapaan).

## 1. Gaya visual

Neumorphism lembut, simple, tidak berlebihan. Referensi: dashboard biru soft-UI (kartu timbul
berlatar biru muda, sidebar kiri, header berisi pencarian dan ikon, kartu statistik, tabel bersih).
Ambil dari referensi hijau hanya TATA LETAK (kartu statistik di atas, grafik batang, donut progres),
bukan warnanya.

Token (definisikan sekali di `src/index.css`, cek versi Tailwind di `apps/web/package.json`):
- Latar `#e9edf5`, permukaan kartu `#eef2f9`.
- Aksen biru: blue-600 utama, blue-700 hover. Teks slate-900 (utama) dan slate-600 (sekunder).
- Merah hanya untuk stok menipis (<= 5), habis (0), dan error. Donut kondisi stok:
  aman = biru, menipis = merah, habis = slate-900.
- Radius 16 sampai 24px. Bayangan:
  - raised: `8px 8px 18px rgba(163,177,198,.55), -8px -8px 18px rgba(255,255,255,.9)`
  - raised-sm: `4px 4px 10px rgba(163,177,198,.5), -4px -4px 10px rgba(255,255,255,.9)`
  - inset: `inset 4px 4px 10px rgba(163,177,198,.5), inset -4px -4px 10px rgba(255,255,255,.9)`
- Kelas yang dipakai ulang: `.neu-card` (raised), `.neu-inset` (input/area cekung), `.neu-btn`,
  `.neu-btn-primary` (biru solid, teks putih), `.nav-item` (lihat bagian 2).
- Kontras teks minimal 4,5:1. Neumorphism cenderung pucat: tombol utama selalu biru solid,
  input diberi garis tipis selain bayangan cekung, fokus keyboard punya ring biru yang jelas.
- Font: Plus Jakarta Sans (via `@fontsource-variable/plus-jakarta-sans` kalau disetujui) atau
  Inter/system-ui sebagai cadangan.

## 2. Interaksi dan gerak (smooth tapi biasa saja)

- Semua transisi 150 sampai 250ms, `ease-out`. Tidak ada animasi yang menghalangi pekerjaan.
- `.nav-item` DIPAKAI BERSAMA oleh item sidebar DAN tombol ikon di header (lonceng, profil),
  supaya hover-nya persis sama: diam = datar, hover = naik sedikit (raised-sm) + teks biru,
  ditekan = inset, aktif/terpilih = inset + teks dan ikon biru.
- Perpindahan halaman: fade-in 200ms. Dropdown dan modal: fade + geser 4px.
- Hormati `prefers-reduced-motion`: matikan gerak, pakai fade singkat saja.
- Tombol menampilkan status loading dan dinonaktifkan selama proses.

## 3. Layout

- Satu `AppLayout` dipakai semua role (jangan menggandakan layout/halaman per role).
- Sidebar kiri (desktop) berisi logo teks "SavE Product", menu sesuai role (bagian 4), kartu profil
  singkat + tombol Keluar di bawah. Di layar kecil: berubah menjadi drawer (tombol menu di header).
- Header: sapaan "Halo, {nama}" + judul halaman, tombol lonceng notifikasi (berfungsi, bagian 5),
  chip profil (inisial/avatar + nama + role) dengan dropdown: Profil, Keluar.
- Responsif, terutama lebar ponsel (scan QR dilakukan di ponsel). Tabel besar boleh scroll horizontal
  di dalam kartunya, bukan di seluruh halaman.

## 4. Role, hak akses, dan menu

Nama role: `admin`, `pemilik`, `kepala_gudang`. Prefix alamat: `/admin`, `/pemilik`, `/gudang`
(`dashboardPath` di ProtectRoutes). Sub-alamat sama untuk semua role:
`dashboard`, `produk`, `supplier`, `barang-masuk`, `stok-keluar`, `scan`, `laporan`, `profil`.
(Pastikan route Barang Keluar memakai `stok-keluar`, bukan `barang-keluar`.)

Semua aturan akses ada di SATU file `src/auth/permissions.js` (gampang diubah), dipakai untuk
menu, route guard, dan menyembunyikan tombol.

| Fitur | admin | kepala_gudang | pemilik |
|---|---|---|---|
| Dashboard | ya | ya | ya |
| Barang | tambah, ubah, hapus | lihat, tambah, ubah, tanpa hapus | Stok, lihat saja, tanpa QR |
| Supplier | tambah, ubah, hapus | lihat saja | tidak ada menu |
| Barang Masuk | catat, ubah, hapus | catat, ubah, hapus | tidak |
| Barang Keluar | catat, ubah, hapus | catat, ubah, hapus | tidak |
| Scan QR | ya | ya | tidak |
| Laporan + ekspor | ya | ya | ya |
| Profil | ya | ya | ya |
| Reset data | ya | tidak | tidak |

Stok barang tidak diedit lewat formulir barang; barang baru dimulai dari stok 0.
Perubahan stok dilakukan melalui transaksi.

Akses ke halaman tanpa izin: arahkan ke dashboard role-nya. Tombol aksi tanpa izin tidak
ditampilkan (bukan hanya dinonaktifkan). Ini hanya pengaturan tampilan; keamanan sebenarnya
tetap di backend nanti.

## 5. Stok minimum dan notifikasi

- `MIN_STOK = 5` di satu konstanta (`src/config/stok.js`). Stok <= 5 = menipis, stok 0 = habis.
- Lonceng di header: badge jumlah belum dibaca, dropdown daftar barang menipis
  ("Kertas Foto 260 gsm: tinggal 3 pcs (min. 5)"), klik item membuka Data Barang, tombol
  "Tandai semua dibaca", keadaan kosong "Semua stok aman". Tutup dengan klik di luar dan Esc;
  bisa dioperasikan dengan keyboard; `aria-label` jelas.
- Notifikasi diturunkan dari data stok (bukan disimpan manual). Status "sudah dibaca" disimpan di
  localStorage; kalau stok suatu barang naik di atas 5 lalu turun lagi, muncul sebagai baru.
- Saat transaksi (barang keluar / scan) membuat stok jatuh ke <= 5, tampilkan toast
  "Stok {nama} tinggal {n}".
- Baris barang menipis di tabel diberi lencana merah.

## 6. Lapisan data dummy (disiapkan untuk diganti API)

- `src/data/dummy.js`: berisi 12 barang dan 3 supplier. Data memakai lima kategori:
  Produk Mug, Kertas, Tinta, Lakban, dan Pelindung Paket.
- Satuan stok adalah pcs, lembar, ml, roll, dan meter. Stok berupa bilangan bulat.
- Riwayat transaksi dibuat harian dari 1 September sampai 2 Desember 2026 dan
  saldo transaksi dijaga agar tidak negatif.
- Harga tetap disimpan sebagai data internal, tetapi tidak ditampilkan di UI.
- Bentuk data mengikuti contract (camelCase): barang `{kodeBarang, namaBarang, kategori, satuan,
  harga, stok}`; supplier `{kodeSupplier, namaSupplier, kontak, alamat}`; barangMasuk
  `{id, tanggal, kodeBarang, kodeSupplier, jumlah, keterangan, userId}`; barangKeluar
  `{id, tanggal, kodeBarang, jumlah, keterangan, userId}`. (Di backend nanti `harga` berupa string
  Decimal; di UI diubah ke angka.)
- `DataProvider` (React Context + useReducer) menyimpan semua data dan menyalinnya ke
  localStorage (`save-product-dummy-v1`) agar tidak hilang saat refresh. Tombol
  "Reset data" berada di bagian bawah Profil dan khusus admin.
- Semua operasi lewat fungsi di `src/services/*.js` yang mengembalikan Promise (misal
  `listBarang()`, `createBarang()`, `catatBarangMasuk()`, `catatBarangKeluar()`), supaya nanti
  isinya cukup diganti `fetch` ke API tanpa mengubah halaman.
- Transaksi barang masuk menambah stok; barang keluar mengurangi stok dan DITOLAK bila stok
  tidak cukup. Barang masuk wajib memilih supplier (sesuai contract).

## 7. Halaman dan CRUD

Semua form: validasi di tempat (pesan di bawah kolom), tombol Simpan loading, toast sukses/gagal,
konfirmasi sebelum hapus, keadaan kosong yang ramah. Semua tabel: pencarian dan urutan sederhana.

- Data Barang (`produk`): tabel (kode, nama, kategori, satuan, stok, status), tambah/ubah
  lewat modal, hapus sesuai izin. Harga internal tidak ditampilkan. Kolom aksi dapat
  memuat tombol "QR" sesuai izin (bagian 8). Tombol "Cetak semua label QR".
  Kode barang unik dan tidak bisa diubah setelah dibuat.
- Supplier: tabel dan modal tambah/ubah/hapus (admin). Kepala gudang hanya melihat.
- Barang Masuk dan Barang Keluar: form (barang, supplier untuk masuk, jumlah, tanggal, keterangan)
  + riwayat di bawahnya. Admin dan kepala gudang dapat mengubah atau menghapus riwayat.
  Mengubah atau menghapus transaksi masuk mengurangi stok sesuai jumlah lama dan ditolak
  bila hasilnya negatif; mengubah atau menghapus transaksi keluar mengembalikan stok lama.
- Profil: ubah nama dan username, ganti password (lama, baru, konfirmasi; minimal 8 karakter),
  avatar inisial. Perubahan nama memperbarui header (dan localStorage `nama`).

## 8. QR code

- Isi QR = `kodeBarang` apa adanya (contoh `BRG-001`). Saat dipindai, cocokkan dengan data;
  tidak ada = "Barang tidak ditemukan".
- Membuat QR: `qrcode.react` (jangan buat sendiri). Modal QR: gambar QR, kode, nama, tombol Unduh PNG
  dan Cetak. "Cetak semua label QR" = halaman cetak berbentuk grid 3 kolom (CSS `@media print`).
- Memindai (`scan`): `html5-qrcode` (atau pustaka setara yang terawat; sebutkan pilihannya).
  Area kamera berbingkai cekung, tombol Mulai/Berhenti, kamera dimatikan saat pindah halaman.
  Hasil tampil sebagai kartu: nama, kode, stok sekarang, status. Pilih Masuk atau Keluar, jumlah
  (stepper), supplier (kalau masuk), keterangan, Simpan; setelah simpan siap memindai berikutnya.
  Abaikan pindaian ganda dalam 1,5 detik.
- Cadangan: kolom "ketik kode barang" + Enter (juga melayani scanner USB yang mengetik seperti
  keyboard). Tangani: izin kamera ditolak, tidak ada kamera, QR tidak dikenal.
- Catatan: kamera browser hanya jalan di `localhost` atau HTTPS. Mengetes dari ponsel lewat
  alamat IP jaringan (http) tidak akan mengizinkan kamera; jelaskan ini di komentar atau README.

## 9. Animasi masuk setelah login

Hanya aktif SETELAH login sukses (respons API OK), bukan saat gagal.
- Komponen `SplashTransition`: overlay layar penuh berlatar `#e9edf5`, teks "SavE Product"
  (tebal, rapat, warna slate-900 dengan kata "Product" atau garis bawah aksen biru).
- Urutan (total sekitar 1,6 detik): fade-in + zoom-in (scale 0,85 ke 1,0, ~600ms) lalu zoom-out
  (scale 1,0 ke 1,6 sambil memudar, ~600ms). Pada ~1,2 detik lakukan navigate ke dashboard sesuai
  role (halaman dimuat di belakang overlay), lalu overlay hilang dan dashboard fade-in.
- CSS keyframes atau transisi biasa, tanpa pustaka animasi baru. Cegah klik ganda tombol Login.
  `prefers-reduced-motion`: ganti dengan fade 300ms.

## 10. Dashboard dan Laporan (grafik)

Pustaka grafik: Recharts. Semua grafik responsif, ada tooltip, animasi masuk singkat (<= 600ms),
dan ringkasan teks untuk pembaca layar. Warna sesuai bagian 1.

Dashboard (semua role, aksi cepat menyesuaikan izin):
1. Kartu statistik mencakup Total Barang, Barang Aman, Stok Menipis, dan Transaksi Bulan Ini.
2. Grafik batang "Stok per Kategori" dengan pilihan kategori; satuan stok ditampilkan.
3. Grafik "Masuk vs Keluar" dengan pilihan kategori. Pilihan "Semua" menghitung
   jumlah transaksi, bukan menjumlahkan stok dari satuan berbeda.
4. Donut "Kondisi Stok" (aman / menipis / habis).
5. Daftar "Perlu Restock" dan "Aktivitas Terbaru".
6. Aksi cepat: Scan QR, Barang Masuk, Barang Keluar (hanya yang diizinkan).

Laporan (semua role):
- Filter periode, kategori, dan barang (semua atau beberapa).
- Grafik garis stok akhir per bulan per barang terpilih hanya membandingkan satuan
  yang sama. Untuk semua kategori, laporan tidak menjumlahkan stok dari satuan berbeda.
- Grafik batang masuk vs keluar mengikuti kategori terpilih; pilihan "Semua"
  menunjukkan jumlah transaksi.
- Tabel ringkasan per barang: stok awal, masuk, keluar, stok akhir, status.
- Tabel riwayat transaksi. Tombol "Ekspor CSV" dan "Cetak" (CSS print).

## 11. Kualitas

- Pakai pola yang sudah ada: named export untuk halaman, impor dengan kurung kurawal, pola
  `ProtectRoutes` dengan `allowedRoles`. Jangan menulis ulang kerjaan yang sudah jalan; ubah
  seminimal mungkin dan tampilkan diff.
- Komponen kecil dan dipakai ulang (Card, Button, Modal, Toast, Table, EmptyState, StatusBadge).
- Aksesibilitas dasar: label pada input, `aria-label` pada tombol ikon, fokus terlihat, modal
  menjebak fokus dan bisa ditutup dengan Esc.
- Pustaka baru hanya yang disebut di dokumen ini (recharts, qrcode.react, html5-qrcode, ikon
  lucide-react bila belum ada). Sebutkan perintah `pnpm --filter web add ...` SEBELUM menjalankan.
  Kalau lockfile gagal ditulis karena OneDrive, berhenti dan lapor.
- Di akhir tiap tahap, ringkas file yang berubah dan cara mengetesnya di browser.
