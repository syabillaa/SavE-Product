import React from "react";
import { Navigate, Outlet } from "react-router-dom";

export const dashboardPath = {
  admin: "/admin/dashboard",
  pemilik: "/pemilik/dashboard",
  kepala_gudang: "/gudang/dashboard",
};

export const ProtectRoutes = ({ allowedRoles = [] }) => {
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

  // Role tidak sesuai halaman, arahkan ke dashboard role-nya sendiri
  if (!allowedRoles.includes(role)) {
    return <Navigate to={dashboardPath[role]} replace />;
  }

  return <Outlet />;
};

export default ProtectRoutes;
