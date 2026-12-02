import { NavLink, useNavigate } from "react-router-dom";
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  PackageMinus,
  PackagePlus,
  ScanLine,
  Truck,
  UserCircle,
} from "lucide-react";
import { getMenuForRole } from "../auth/permissions";
import { ROLE_LABELS } from "../auth/roleLabels";
import { BrandLogo } from "./BrandLogo";

const icons = {
  dashboard: LayoutDashboard,
  produk: Package,
  supplier: Truck,
  masuk: PackagePlus,
  keluar: PackageMinus,
  scan: ScanLine,
  laporan: FileText,
  profil: UserCircle,
};

export const SidebarAdmin = ({ drawerOpen = false, onNavigate }) => {
  const navigate = useNavigate();
  const role = localStorage.getItem("role") || "admin";
  const nama = localStorage.getItem("nama") || "Pengguna";
  const items = getMenuForRole(role);

  const handleLogout = () => {
    ["token", "role", "nama"].forEach((key) => localStorage.removeItem(key));
    navigate("/login", { replace: true });
    onNavigate?.();
  };

  return (
    <aside
      aria-label="Navigasi utama"
      className={`neu-card neu-card-static fixed inset-y-3 left-3 z-40 m-0 flex w-[min(18rem,calc(100vw-1.5rem))] shrink-0 flex-col p-5 transition-transform duration-200 ease-out md:static md:m-4 md:h-[calc(100dvh-2rem)] md:w-64 md:translate-x-0 ${
        drawerOpen ? "translate-x-0" : "-translate-x-[120%] md:translate-x-0"
      }`}
    >
      <div className="text-center">
        <BrandLogo size="sm" />
      </div>

      <div className="neu-card mt-6 flex flex-col items-center gap-2 p-4 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-blue-600 text-xl font-bold text-white">
          {nama.charAt(0).toUpperCase()}
        </div>
        <p className="font-bold text-slate-900">{nama}</p>
        <p className="text-xs text-slate-600">{ROLE_LABELS[role] || "Pengguna"}</p>
      </div>

      <nav className="mt-6 min-h-0 flex-1 space-y-2 overflow-y-auto p-1">
        {items.map(({ label, path, icon }) => {
          const Icon = icons[icon];
          return (
            <NavLink
              key={path}
              to={path}
              onClick={onNavigate}
              className="nav-item flex items-center gap-3 px-4 py-3 text-sm font-semibold"
            >
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              {label}
            </NavLink>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={handleLogout}
        className="nav-item mt-4 flex w-full items-center justify-center gap-3 p-3 text-sm font-bold"
      >
        <LogOut aria-hidden="true" className="h-5 w-5" />
        Keluar
      </button>
    </aside>
  );
};
