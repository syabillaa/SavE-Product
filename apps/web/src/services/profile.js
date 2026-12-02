import { assertCanCurrentUser } from "../auth/permissions";

const passwordAwalDemo = {
  admin: "admin123",
  pemilik: "pemilik123",
  kepala_gudang: "gudang123",
};

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function getProfile(role, { state }) {
  const profile = state.profiles.find((item) => item.role === role);
  if (!profile) throw new Error("Profil tidak ditemukan.");
  const namaTersimpan = localStorage.getItem("nama");
  return namaTersimpan ? { ...profile, nama: namaTersimpan } : profile;
}

export async function updateProfile(role, input, { state, dispatch }) {
  const activeRole = assertCanCurrentUser("profil", "update");
  if (activeRole !== role) throw new Error("Anda tidak punya izin untuk aksi ini");
  const nama = input.nama.trim();
  const username = input.username.trim();
  if (!nama || !username) throw new Error("Nama dan username wajib diisi.");
  if (
    state.profiles.some(
      (profile) => profile.role !== role && profile.username.toLowerCase() === username.toLowerCase(),
    )
  ) {
    throw new Error("Username sudah digunakan akun lain.");
  }

  const existing = state.profiles.find((item) => item.role === role);
  if (!existing) throw new Error("Profil tidak ditemukan.");
  const profile = { ...existing, nama, username };
  dispatch({ type: "profile/update", payload: profile });
  localStorage.setItem("nama", nama);
  return profile;
}

export async function changePassword(role, input, { state, dispatch }) {
  const activeRole = assertCanCurrentUser("profil", "update");
  if (activeRole !== role) throw new Error("Anda tidak punya izin untuk aksi ini");
  const profile = state.profiles.find((item) => item.role === role);
  if (!profile) throw new Error("Profil tidak ditemukan.");
  if (input.passwordBaru.length < 8) {
    throw new Error("Password baru minimal 8 karakter.");
  }
  const passwordHash =
    profile.passwordHash || (await hashPassword(passwordAwalDemo[role]));
  if ((await hashPassword(input.passwordLama)) !== passwordHash) {
    throw new Error("Password lama tidak cocok.");
  }

  const updated = {
    ...profile,
    passwordHash: await hashPassword(input.passwordBaru),
  };
  dispatch({ type: "profile/update", payload: updated });
  return true;
}

