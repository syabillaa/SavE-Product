import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { canAccessPath } from "../auth/permissions";

export const dashboardPath = {
  admin: "/admin/dashboard",
  pemilik: "/pemilik/dashboard",
  kepala_gudang: "/gudang/dashboard",
};

export const ProtectRoutes = () => {
  const { pathname } = useLocation();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Belum login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Role tidak dikenal (data localStorage rusak), paksa login ulang
  if (!dashboardPath[role]) {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("nama");
    return <Navigate to="/login" replace />;
  }

  // Tolak route yang tidak diizinkan untuk role aktif.
  if (!canAccessPath(role, pathname)) {
    return <Navigate to={dashboardPath[role]} replace />;
  }

  return <Outlet />;
};

export default ProtectRoutes;
