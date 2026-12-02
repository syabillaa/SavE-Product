import { KATEGORI_BARANG } from "../config/kategori";

const periodeGrafik = ["2026-09", "2026-10", "2026-11", "2026-12"];

const namaPeriode = (periode) =>
  new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric" }).format(
    new Date(`${periode}-01T00:00:00`),
  );

export async function getDashboardData(data, tanggalSekarang = new Date()) {
  const { barang, suppliers, barangMasuk, barangKeluar } = data;
  const namaBarang = new Map(
    barang.map((item) => [item.kodeBarang, item.namaBarang]),
  );
  const kategoriBarang = new Map(
    barang.map((item) => [item.kodeBarang, item.kategori]),
  );
  const satuanKategori = new Map(
    KATEGORI_BARANG.map((kategori) => [
      kategori,
      barang.find((item) => item.kategori === kategori)?.satuan || "",
    ]),
  );
  const namaSupplier = new Map(
    suppliers.map((item) => [item.kodeSupplier, item.namaSupplier]),
  );
  const periodeIni = `${tanggalSekarang.getFullYear()}-${String(
    tanggalSekarang.getMonth() + 1,
  ).padStart(2, "0")}`;

  const aktivitas = [
    ...barangMasuk.map((item) => ({ ...item, jenis: "Masuk" })),
    ...barangKeluar.map((item) => ({ ...item, jenis: "Keluar" })),
  ]
    .map((item) => ({
      ...item,
      namaBarang: namaBarang.get(item.kodeBarang) || item.kodeBarang,
      namaSupplier: namaSupplier.get(item.kodeSupplier),
    }))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  return {
    statistik: {
      totalBarang: barang.length,
      barangAman: barang.filter((item) => item.stok > 5).length,
      stokMenipis: barang.filter((item) => item.stok > 0 && item.stok <= 5)
        .length,
      transaksiBulanIni: aktivitas.filter((item) =>
        item.tanggal.startsWith(periodeIni),
      ).length,
    },
    stokPerBarang: barang.map((item) => ({
      namaBarang: item.namaBarang,
      kodeBarang: item.kodeBarang,
      kategori: item.kategori,
      satuan: item.satuan,
      stok: Number(item.stok || 0),
    })),
    kondisiStok: [
      { nama: "Aman", jumlah: barang.filter((item) => item.stok > 5).length },
      {
        nama: "Menipis",
        jumlah: barang.filter((item) => item.stok > 0 && item.stok <= 5).length,
      },
      { nama: "Habis", jumlah: barang.filter((item) => item.stok <= 0).length },
    ],
    perBulan: periodeGrafik.map((periode) => {
      const masuk = barangMasuk.filter((item) => item.tanggal.startsWith(periode));
      const keluar = barangKeluar.filter((item) => item.tanggal.startsWith(periode));
      const kategori = Object.fromEntries(
        KATEGORI_BARANG.map((namaKategori) => [
          namaKategori,
          {
            satuan: satuanKategori.get(namaKategori),
            masuk: masuk
              .filter((item) => kategoriBarang.get(item.kodeBarang) === namaKategori)
              .reduce((total, item) => total + Number(item.jumlah), 0),
            keluar: keluar
              .filter((item) => kategoriBarang.get(item.kodeBarang) === namaKategori)
              .reduce((total, item) => total + Number(item.jumlah), 0),
          },
        ]),
      );
      return {
        periode: namaPeriode(periode),
        transaksiMasuk: masuk.length,
        transaksiKeluar: keluar.length,
        kategori,
      };
    }),
    perluRestock: barang
      .filter((item) => item.stok <= 5)
      .sort((a, b) => a.stok - b.stok),
    aktivitasTerbaru: aktivitas.slice(0, 8),
  };
}
