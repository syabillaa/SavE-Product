import { db } from "./db.ts";
import { hash } from "bcryptjs";
import { pathToFileURL } from "node:url";

const users = [
  { nama: "Admin", username: "admin", password: "admin123", role: "admin" },
  { nama: "Pemilik", username: "pemilik", password: "pemilik123", role: "pemilik" },
  { nama: "Kepala Gudang", username: "gudang", password: "gudang123", role: "kepala_gudang" },
] as const;

const barangAwal = [
  { kodeBarang: "BRG-001", namaBarang: "Mug", kategori: "Produk Mug", satuan: "pcs", harga: "0", stok: 5 },
  { kodeBarang: "BRG-002", namaBarang: "Dus Mug", kategori: "Produk Mug", satuan: "pcs", harga: "0", stok: 35 },
  { kodeBarang: "BRG-003", namaBarang: "Kertas Sublim", kategori: "Kertas", satuan: "lembar", harga: "0", stok: 85 },
  { kodeBarang: "BRG-004", namaBarang: "Kertas Foto 230 gsm", kategori: "Kertas", satuan: "lembar", harga: "0", stok: 11 },
  { kodeBarang: "BRG-005", namaBarang: "Kertas Foto 260 gsm", kategori: "Kertas", satuan: "lembar", harga: "0", stok: 14 },
  { kodeBarang: "BRG-006", namaBarang: "Kertas A4 80 gsm", kategori: "Kertas", satuan: "lembar", harga: "0", stok: 298 },
  { kodeBarang: "BRG-007", namaBarang: "Kertas F4 80 gsm", kategori: "Kertas", satuan: "lembar", harga: "0", stok: 736 },
  { kodeBarang: "BRG-008", namaBarang: "Tinta Sublim CMYK", kategori: "Tinta", satuan: "ml", harga: "0", stok: 53 },
  { kodeBarang: "BRG-009", namaBarang: "Tinta Bulk CMYK", kategori: "Tinta", satuan: "ml", harga: "0", stok: 152 },
  { kodeBarang: "BRG-010", namaBarang: "Lakban Bening 200y", kategori: "Lakban", satuan: "roll", harga: "0", stok: 4 },
  { kodeBarang: "BRG-011", namaBarang: "Lakban Fragile 300y", kategori: "Lakban", satuan: "roll", harga: "0", stok: 3 },
  { kodeBarang: "BRG-012", namaBarang: "Bubble Wrap", kategori: "Pelindung Paket", satuan: "meter", harga: "0", stok: 23 },
];

const supplierAwal = [
  { kodeSupplier: "SUP-001", namaSupplier: "Prima Kemasan", kontak: "081234567801", alamat: "Bandung" },
  { kodeSupplier: "SUP-002", namaSupplier: "Sumber Kertas", kontak: "081234567802", alamat: "Jakarta" },
  { kodeSupplier: "SUP-003", namaSupplier: "Warna Teknik", kontak: "081234567803", alamat: "Bekasi" },
];

let pendingSeed: Promise<void> | undefined;

async function runSeed(): Promise<void> {
  let adminUserId: number | undefined;

  for (const user of users) {
    const password = await hash(user.password, 10);
    const savedUser = await db.orm.public.User.upsert({
      create: {
        ...user,
        password,
      },
      update: {},
      conflictOn: { username: user.username },
    });

    if (user.username === "admin") {
      adminUserId = savedUser.id;
    }
  }

  if (adminUserId === undefined) {
    throw new Error("Akun admin tidak ditemukan setelah seed.");
  }

  for (const item of barangAwal) {
    await db.orm.public.Barang.upsert({
      create: {
        ...item,
        userId: adminUserId,
      },
      update: {
        namaBarang: item.namaBarang,
        kategori: item.kategori,
        satuan: item.satuan,
        harga: item.harga,
        stok: item.stok,
      },
      conflictOn: { kodeBarang: item.kodeBarang },
    });
  }

  for (const supplier of supplierAwal) {
    await db.orm.public.Supplier.upsert({
      create: supplier,
      update: {
        namaSupplier: supplier.namaSupplier,
        kontak: supplier.kontak,
        alamat: supplier.alamat,
      },
      conflictOn: { kodeSupplier: supplier.kodeSupplier },
    });
  }
}

export function seed(): Promise<void> {
  pendingSeed ??= runSeed().catch((error: unknown) => {
    pendingSeed = undefined;
    throw error;
  });
  return pendingSeed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await seed();
  } finally {
    await db.close();
  }
}
