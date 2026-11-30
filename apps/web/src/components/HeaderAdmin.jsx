import React from "react";
import { useLocation } from "react-router-dom";
import { Bell, UserCircle } from "lucide-react";

const pageTitles = {
  "/admin/dashboard": "Dashboard",
  "/admin/produk": "Data Produk",
  "/admin/kategori": "Kategori",
  "/admin/pesanan": "Pesanan",
  "/admin/stok-keluar": "Stok Keluar",
  "/admin/pelanggan": "Pelanggan",
};

export const HeaderAdmin = () => {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || "Panel Admin";

  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <h2 className="text-lg font-semibold text-gray-800">{title}</h2>

      <div className="flex items-center gap-4">
        {/* Notifikasi (nanti dihubungkan ke stok menipis) */}
        <button
          type="button"
          className="relative rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Info user */}
        <div className="flex items-center gap-2 border-l border-gray-200 pl-4">
          <UserCircle className="h-8 w-8 text-gray-400" />
          <div className="leading-tight">
            <p className="text-sm font-medium text-gray-800">Admin Toko</p>
            <p className="text-xs text-gray-500">Admin</p>
          </div>
        </div>
      </div>
    </header>
  );
};
