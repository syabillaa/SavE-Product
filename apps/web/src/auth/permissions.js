export const PERMISSIONS = {
  admin: {
    dashboard: ["view"],
    produk: ["view", "create", "update", "delete", "qr", "printLabels"],
    supplier: ["view", "create", "update", "delete"],
    barangMasuk: ["view", "create", "update", "delete"],
    stokKeluar: ["view", "create", "update", "delete"],
    scan: ["view", "create"],
    laporan: ["view", "export", "print"],
    profil: ["view", "update"],
    notifikasi: ["view", "manage"],
    data: ["reset"],
  },
  kepala_gudang: {
    dashboard: ["view"],
    produk: ["view", "create", "update", "qr", "printLabels"],
    supplier: ["view"],
    barangMasuk: ["view", "create", "update", "delete"],
    stokKeluar: ["view", "create", "update", "delete"],
    scan: ["view", "create"],
    laporan: ["view", "export", "print"],
    profil: ["view", "update"],
    notifikasi: ["view", "manage"],
  },
  pemilik: {
    dashboard: ["view"],
    produk: ["view"],
    laporan: ["view", "export", "print"],
    profil: ["view", "update"],
    notifikasi: ["view"],
  },
};

const ACTION_ALIASES = {
  barang: "produk",
  transaksi: "barangMasuk",
};

const menuDefinitions = [
  { feature: "dashboard", label: "Dashboard", suffix: "dashboard", icon: "dashboard" },
  { feature: "produk", label: "Data Barang", ownerLabel: "Stok", suffix: "produk", icon: "produk" },
  { feature: "supplier", label: "Supplier", suffix: "supplier", icon: "supplier" },
  { feature: "barangMasuk", label: "Barang Masuk", suffix: "barang-masuk", icon: "masuk" },
  { feature: "stokKeluar", label: "Barang Keluar", suffix: "stok-keluar", icon: "keluar" },
  { feature: "scan", label: "Scan QR", suffix: "scan", icon: "scan" },
  { feature: "laporan", label: "Laporan", suffix: "laporan", icon: "laporan" },
  { feature: "profil", label: "Profil", suffix: "profil", icon: "profil" },
];

export function getRolePrefix(role) {
  return role === "kepala_gudang" ? "/gudang" : `/${role}`;
}

export function can(role, feature, action = "view") {
  if (feature.includes(":")) {
    [feature, action] = feature.split(":");
  }
  const resolvedFeature = ACTION_ALIASES[feature] || feature;
  if (feature === "transaksi" && action === "ubah") action = "update";
  if (feature === "transaksi" && action === "hapus") action = "delete";
  if (feature === "transaksi" && action === "catat") action = "create";
  if (["ubah", "edit"].includes(action)) action = "update";
  if (["hapus", "remove"].includes(action)) action = "delete";
  if (action === "tambah") action = "create";
  return PERMISSIONS[role]?.[resolvedFeature]?.includes(action) ?? false;
}

export function getMenuLabel(role, feature) {
  const item = menuDefinitions.find((entry) => entry.feature === feature);
  if (!item) return "";
  return role === "pemilik" && item.ownerLabel ? item.ownerLabel : item.label;
}

export function assertCanCurrentUser(feature, action) {
  const role = localStorage.getItem("role");
  if (!can(role, feature, action)) {
    throw new Error("Anda tidak punya izin untuk aksi ini");
  }
  return role;
}

export function getMenuForRole(role) {
  const prefix = getRolePrefix(role);
  return menuDefinitions
    .filter(({ feature }) => can(role, feature))
    .map(({ ownerLabel, ...item }) => ({
      ...item,
      label: role === "pemilik" && ownerLabel ? ownerLabel : item.label,
      path: `${prefix}/${item.suffix}`,
    }));
}

export function canAccessPath(role, pathname) {
  const prefix = getRolePrefix(role);
  if (!pathname.startsWith(`${prefix}/`) && pathname !== prefix) return false;
  const route = pathname.slice(prefix.length).replace(/^\//, "").split("/");
  const suffix = route[0] || "dashboard";
  const menuItem = menuDefinitions.find((item) => item.suffix === suffix);
  if (!menuItem) return false;
  const action = suffix === "produk" && route[1] === "cetak-qr"
    ? "printLabels"
    : "view";
  return can(role, menuItem.feature, action);
}
