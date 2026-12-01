import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, UserCircle } from "lucide-react";

const pageTitles = {
  "/admin/dashboard": "Dashboard",
  "/admin/produk": "Data Barang",
  "/admin/kategori": "Kategori",
  "/admin/pesanan": "Pesanan",
  "/admin/supplier": "Supplier",
  "/admin/barang-masuk": "Barang Masuk",
  "/admin/stok-keluar": "Barang Keluar",
  "/admin/laporan": "Laporan",
  "/admin/pelanggan": "Pelanggan",
  "/admin/profil": "Profil",
};

export const HeaderAdmin = () => {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || "Panel Admin";

  return (
    <header className="sticky top-0 z-20 mx-6 mt-6 flex h-16 shrink-0 items-center justify-between rounded-2xl border border-slate-200 bg-[#e9edf5] px-6 shadow-[6px_6px_14px_#c3cad8,-6px_-6px_14px_#ffffff]">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>

      <div className="flex items-center gap-4">
        {/* Notifikasi (nanti dihubungkan ke stok menipis) */}
        <button
          type="button"
          className="relative rounded-full p-2 text-slate-600 transition hover:shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff] hover:text-blue-700"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Info user */}
        <Link
          to="/admin/profil"
          aria-label="Buka profil admin"
          className="flex items-center gap-2 rounded-2xl border-l border-slate-300 py-2 pl-4 pr-3 text-slate-700 transition duration-200 hover:-translate-y-0.5 hover:shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff] active:translate-y-0 active:shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff]"
        >
          <UserCircle className="h-8 w-8 text-blue-700" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">Admin Toko</p>
            <p className="text-xs text-slate-600">Admin</p>
          </div>
        </Link>
      </div>
    </header>
  );
};
