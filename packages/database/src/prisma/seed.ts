import { db } from "./db.ts";
import { hash } from "bcryptjs";
import { pathToFileURL } from "node:url";

const users = [
  { nama: "Admin", username: "admin", password: "admin123", role: "admin" },
  { nama: "Pemilik", username: "pemilik", password: "pemilik123", role: "pemilik" },
  { nama: "Kepala Gudang", username: "gudang", password: "gudang123", role: "kepala_gudang" },
] as const;

// Stok DUMMY, ganti dengan data asli.
const barangAwal = [
  { kodeBarang: "BRG-001", namaBarang: "Mug", kategori: "Mug", satuan: "pcs", harga: "0", stok: 20 },
  { kodeBarang: "BRG-002", namaBarang: "Dus Mug", kategori: "Mug", satuan: "pcs", harga: "0", stok: 15 },
  { kodeBarang: "BRG-003", namaBarang: "Kertas Sublim", kategori: "Kertas", satuan: "pack", harga: "0", stok: 8 },
  { kodeBarang: "BRG-004", namaBarang: "Kertas Foto 230 gsm", kategori: "Kertas", satuan: "pack", harga: "0", stok: 12 },
  { kodeBarang: "BRG-005", namaBarang: "Kertas Foto 260 gsm", kategori: "Kertas", satuan: "pack", harga: "0", stok: 3 },
  { kodeBarang: "BRG-006", namaBarang: "Kertas A4 80 gsm", kategori: "Kertas", satuan: "rim", harga: "0", stok: 25 },
  { kodeBarang: "BRG-007", namaBarang: "Kertas F4 80 gsm", kategori: "Kertas", satuan: "rim", harga: "0", stok: 18 },
  { kodeBarang: "BRG-008", namaBarang: "Tinta Sublim CMYK", kategori: "Tinta", satuan: "set", harga: "0", stok: 4 },
  { kodeBarang: "BRG-009", namaBarang: "Tinta Bulk CMYK", kategori: "Tinta", satuan: "set", harga: "0", stok: 6 },
  { kodeBarang: "BRG-010", namaBarang: "Lakban Bening 200y", kategori: "Lakban", satuan: "roll", harga: "0", stok: 30 },
  { kodeBarang: "BRG-011", namaBarang: "Lakban Fragile 300y", kategori: "Lakban", satuan: "roll", harga: "0", stok: 10 },
  { kodeBarang: "BRG-012", namaBarang: "Bubble Wrap", kategori: "Packing", satuan: "roll", harga: "0", stok: 5 },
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
      update: {
        nama: user.nama,
        password,
        role: user.role,
      },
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
      },
      conflictOn: { kodeBarang: item.kodeBarang },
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
