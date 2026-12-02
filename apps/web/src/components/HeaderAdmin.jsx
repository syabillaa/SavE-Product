import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Menu, UserCircle, X } from "lucide-react";
import { MIN_STOK } from "../config/stok";
import { ROLE_LABELS } from "../auth/roleLabels";
import { getMenuLabel, getRolePrefix } from "../auth/permissions";
import { useData } from "../context/DataProvider";

const READ_KEY = "save-product-notifications-read-v1";

const pageTitles = {
  dashboard: "Dashboard",
  produk: "Data Barang",
  supplier: "Supplier",
  "barang-masuk": "Barang Masuk",
  "stok-keluar": "Barang Keluar",
  scan: "Scan QR",
  laporan: "Laporan",
  profil: "Profil",
};

function readNotifications() {
  try {
    const stored = JSON.parse(localStorage.getItem(READ_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export const HeaderAdmin = ({ onOpenMenu }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { barang } = useData();
  const [read, setRead] = useState(readNotifications);
  const [open, setOpen] = useState(null);
  const dropdownRef = useRef(null);
  const role = localStorage.getItem("role") || "admin";
  const nama = localStorage.getItem("nama") || "Pengguna";
  const prefix = getRolePrefix(role);
  const routeName = pathname.split("/").at(-1);
  const title = routeName === "produk"
    ? getMenuLabel(role, "produk")
    : pageTitles[routeName] || "Panel";
  const lowStock = useMemo(
    () => barang.filter((item) => item.stok <= MIN_STOK),
    [barang],
  );
  const unreadCount = lowStock.filter(
    (item) => !read.includes(item.kodeBarang),
  ).length;

  useEffect(() => {
    try {
      localStorage.setItem(READ_KEY, JSON.stringify(read));
    } catch {
      // Notifikasi tetap dapat dipakai selama sesi jika penyimpanan gagal.
    }
  }, [read]);

  useEffect(() => {
    const lowCodes = new Set(lowStock.map((item) => item.kodeBarang));
    setRead((current) => current.filter((kode) => lowCodes.has(kode)));
  }, [lowStock]);

  useEffect(() => {
    const closeOutside = (event) => {
      if (!dropdownRef.current?.contains(event.target)) setOpen(null);
    };
    const closeEscape = (event) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, []);

  const handleLogout = () => {
    ["token", "role", "nama"].forEach((key) => localStorage.removeItem(key));
    navigate("/login", { replace: true });
  };

  const openBarang = (kodeBarang) => {
    setRead((current) => [...new Set([...current, kodeBarang])]);
    setOpen(null);
    navigate(`${prefix}/produk`);
  };

  return (
    <header className="sticky top-0 z-20 mx-3 mt-3 flex min-h-16 shrink-0 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#e9edf5] px-4 shadow-[var(--raised-sm)] md:mx-6 md:mt-6 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="nav-item p-2 md:hidden"
          aria-label="Buka menu navigasi"
          onClick={onOpenMenu}
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-xs text-slate-600">Halo, {nama}</p>
          <h2 className="truncate text-base font-bold text-slate-900 md:text-lg">
            {title}
          </h2>
        </div>
      </div>

      <div className="relative flex shrink-0 items-center gap-2" ref={dropdownRef}>
        <button
          type="button"
          className="nav-item relative p-2"
          aria-label={`Notifikasi stok menipis, ${unreadCount} belum dibaca`}
          aria-haspopup="true"
          aria-expanded={open === "notifications"}
          onClick={() => setOpen(open === "notifications" ? null : "notifications")}
        >
          <Bell aria-hidden="true" className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          className="nav-item flex items-center gap-2 px-3 py-2"
          aria-label="Buka menu profil"
          aria-haspopup="true"
          aria-expanded={open === "profile"}
          onClick={() => setOpen(open === "profile" ? null : "profile")}
        >
          <UserCircle aria-hidden="true" className="h-6 w-6 shrink-0" />
          <span className="hidden text-left sm:block">
            <span className="block max-w-32 truncate text-sm font-semibold text-slate-900">
              {nama}
            </span>
            <span className="block text-xs capitalize text-slate-600">
              {ROLE_LABELS[role] || "Pengguna"}
            </span>
          </span>
        </button>

        {open === "notifications" && (
          <section
            className="menu-popover neu-card neu-card-static absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-1.5rem))] p-4"
            aria-label="Daftar notifikasi stok"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900">Stok menipis</h3>
              <button
                type="button"
                className="nav-item p-2"
                aria-label="Tutup notifikasi"
                onClick={() => setOpen(null)}
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            {lowStock.length > 0 ? (
              <ul className="my-2 max-h-64 space-y-2 overflow-y-auto">
                {lowStock.map((item) => (
                  <li key={item.kodeBarang}>
                    <button
                      type="button"
                      className="nav-item w-full p-3 text-left"
                      onClick={() => openBarang(item.kodeBarang)}
                    >
                      <span className="block text-sm font-semibold">
                        {item.namaBarang}: tinggal {item.stok} {item.satuan} (min. {MIN_STOK})
                      </span>
                      {!read.includes(item.kodeBarang) && (
                        <span className="text-xs font-semibold text-blue-700">
                          Baru
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-sm text-slate-600">Semua stok aman.</p>
            )}
            {unreadCount > 0 && (
              <button
                type="button"
                className="neu-btn-primary w-full p-3 text-sm font-semibold"
                onClick={() => setRead(lowStock.map((item) => item.kodeBarang))}
              >
                Tandai semua dibaca
              </button>
            )}
          </section>
        )}

        {open === "profile" && (
          <section
            className="menu-popover neu-card neu-card-static absolute right-0 top-12 z-50 w-48 p-2"
            aria-label="Menu profil"
          >
            <Link
              className="nav-item block p-3 text-sm"
              to={`${prefix}/profil`}
              onClick={() => setOpen(null)}
            >
              Profil
            </Link>
            <button
              type="button"
              className="nav-item w-full p-3 text-left text-sm"
              onClick={handleLogout}
            >
              Keluar
            </button>
          </section>
        )}
      </div>
    </header>
  );
};
