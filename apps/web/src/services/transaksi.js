import { assertCanCurrentUser } from "../auth/permissions";

function makeId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || Date.now()}`;
}

function validateCommon(input, state) {
  const barang = state.barang.find((item) => item.kodeBarang === input.kodeBarang);
  if (!barang) throw new Error("Barang tidak ditemukan.");
  if (!input.tanggal) throw new Error("Tanggal wajib diisi.");
  const jumlah = Number(input.jumlah);
  if (!Number.isInteger(jumlah) || jumlah <= 0) {
    throw new Error("Jumlah harus bilangan bulat lebih dari 0.");
  }
  return { barang, jumlah };
}

export async function catatBarangMasuk(input, { state, dispatch }) {
  assertCanCurrentUser("barangMasuk", "create");
  const { barang, jumlah } = validateCommon(input, state);
  if (!input.kodeSupplier || !state.suppliers.some((item) => item.kodeSupplier === input.kodeSupplier)) {
    throw new Error("Supplier wajib dipilih.");
  }

  const transaksi = {
    id: makeId("BM"),
    tanggal: input.tanggal,
    kodeBarang: barang.kodeBarang,
    kodeSupplier: input.kodeSupplier,
    jumlah,
    keterangan: input.keterangan?.trim() || "",
    userId: input.userId || "USR-ADMIN",
  };
  const stokBaru = barang.stok + jumlah;
  dispatch({ type: "transaksi/masuk", payload: transaksi });
  return { transaksi, barang: { ...barang, stok: stokBaru } };
}

export async function catatBarangKeluar(input, { state, dispatch }) {
  assertCanCurrentUser("stokKeluar", "create");
  const { barang, jumlah } = validateCommon(input, state);
  if (jumlah > barang.stok) {
    throw new Error(`Stok ${barang.namaBarang} tidak cukup. Tersedia ${barang.stok} ${barang.satuan}.`);
  }

  const transaksi = {
    id: makeId("BK"),
    tanggal: input.tanggal,
    kodeBarang: barang.kodeBarang,
    jumlah,
    keterangan: input.keterangan?.trim() || "",
    userId: input.userId || "USR-ADMIN",
  };
  const stokBaru = barang.stok - jumlah;
  dispatch({ type: "transaksi/keluar", payload: transaksi });
  return { transaksi, barang: { ...barang, stok: stokBaru } };
}

