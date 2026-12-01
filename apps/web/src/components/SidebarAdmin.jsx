import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Truck,
  PackagePlus,
  PackageMinus,
  FileText,
  LogOut,
} from "lucide-react";

const menuItems = [
  { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Data Barang", path: "/admin/produk", icon: Package },
  { label: "Supplier", path: "/admin/supplier", icon: Truck },
  { label: "Barang Masuk", path: "/admin/barang-masuk", icon: PackagePlus },
  { label: "Barang Keluar", path: "/admin/stok-keluar", icon: PackageMinus },
  { label: "Laporan", path: "/admin/laporan", icon: FileText },
];

const raised = "shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";

export const SidebarAdmin = () => {
  const navigate = useNavigate();
  const nama = localStorage.getItem("nama") || "Admin";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("nama");
    navigate("/login", { replace: true });
  };

  return (
    <aside className="m-4 flex h-[calc(100vh-2rem)] w-64 shrink-0 flex-col rounded-[28px] bg-[#e9edf5] px-4 py-6 shadow-[10px_10px_24px_#c3cad8,-10px_-10px_24px_#ffffff]">
      {/* Header */}
      <h1 className="text-center text-lg font-extrabold text-slate-900">
        SavE <span className="text-blue-700">Product</span>
      </h1>

      {/* Profil */}
      <div className="mt-6 flex flex-col items-center gap-2">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-full text-2xl font-extrabold text-blue-700 ${raised}`}
        >
          {nama.charAt(0).toUpperCase()}
        </div>
        <p className="font-bold text-slate-900">{nama}</p>
        <p className="text-xs text-slate-600">Panel Admin</p>
      </div>

      {/* Menu */}
      <nav className="mt-6 min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
        {menuItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold transition ${
                isActive
                  ? `bg-blue-700 text-white ${raised}`
                  : "text-slate-800 hover:shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff]"
              }`
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <button
        type="button"
        onClick={handleLogout}
        className={`mt-4 flex w-full items-center justify-center gap-3 rounded-2xl py-3 text-sm font-bold text-slate-900 transition active:shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff] ${raised}`}
      >
        <LogOut className="h-5 w-5" />
        Keluar
      </button>
    </aside>
  );
};
