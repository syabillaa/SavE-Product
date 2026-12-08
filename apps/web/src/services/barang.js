import { assertCanCurrentUser } from "../auth/permissions";

export async function listBarang({ state }) {
  return [...state.barang].sort((a, b) =>
    a.kodeBarang.localeCompare(b.kodeBarang),
  );
}

export async function createBarang(input, { state, dispatch }) {
  assertCanCurrentUser("produk", "create");
  const kodeBarang = input.kodeBarang.trim().toUpperCase();
  if (state.barang.some((item) => item.kodeBarang === kodeBarang)) {
    throw new Error("Kode barang sudah digunakan.");
  }

  const barang = {
    ...input,
    id: input.id || `BRG-${Date.now()}`,
    kodeBarang,
    stok: 0,
  };
  dispatch({ type: "barang/create", payload: barang });
  return barang;
}

export async function updateBarang(kodeBarang, input, { state, dispatch }) {
  assertCanCurrentUser("produk", "update");
  const existing = state.barang.find((item) => item.kodeBarang === kodeBarang);
  if (!existing) throw new Error("Barang tidak ditemukan.");

  // Kode identitas selalu memakai kode awal dan tidak dapat diubah.
  const barang = {
    ...existing,
    ...input,
    kodeBarang: existing.kodeBarang,
    stok: existing.stok,
  };
  dispatch({ type: "barang/update", payload: barang });
  return barang;
}

export async function deleteBarang(kodeBarang, { state, dispatch }) {
  assertCanCurrentUser("produk", "delete");
  if (!state.barang.some((item) => item.kodeBarang === kodeBarang)) {
    throw new Error("Barang tidak ditemukan.");
  }
  dispatch({ type: "barang/delete", payload: kodeBarang });
  return kodeBarang;
}

