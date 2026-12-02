import { assertCanCurrentUser } from "../auth/permissions";

export async function listSuppliers({ state }) {
  return [...state.suppliers].sort((a, b) =>
    a.kodeSupplier.localeCompare(b.kodeSupplier),
  );
}

export async function createSupplier(input, { state, dispatch }) {
  assertCanCurrentUser("supplier", "create");
  const kodeSupplier = input.kodeSupplier.trim().toUpperCase();
  if (state.suppliers.some((item) => item.kodeSupplier === kodeSupplier)) {
    throw new Error("Kode supplier sudah digunakan.");
  }
  const supplier = { ...input, id: input.id || `SUP-${Date.now()}`, kodeSupplier };
  dispatch({ type: "supplier/create", payload: supplier });
  return supplier;
}

export async function updateSupplier(kodeSupplier, input, { state, dispatch }) {
  assertCanCurrentUser("supplier", "update");
  const existing = state.suppliers.find(
    (item) => item.kodeSupplier === kodeSupplier,
  );
  if (!existing) throw new Error("Supplier tidak ditemukan.");
  const supplier = { ...existing, ...input, kodeSupplier: existing.kodeSupplier };
  dispatch({ type: "supplier/update", payload: supplier });
  return supplier;
}

export async function deleteSupplier(kodeSupplier, { state, dispatch }) {
  assertCanCurrentUser("supplier", "delete");
  if (!state.suppliers.some((item) => item.kodeSupplier === kodeSupplier)) {
    throw new Error("Supplier tidak ditemukan.");
  }
  dispatch({ type: "supplier/delete", payload: kodeSupplier });
  return kodeSupplier;
}

