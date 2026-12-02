import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { Login } from "../pages/auth/Login";
import ProtectRoutes, { dashboardPath } from "../components/ProtectRoutes";
import AdminRoutes from "./AdminRoutes";
import AppLayout from "../layout/AppLayout";
import { Dashboard } from "../pages/admin/Dashboard";
import { BarangMasuk } from "../pages/admin/BarangMasuk";
import { BarangKeluar } from "../pages/admin/BarangKeluar";
import { Produk } from "../pages/admin/Produk";
import { Supplier } from "../pages/admin/Supplier";
import { CetakLabelQr } from "../pages/admin/CetakLabelQr";
import { Profil } from "../pages/admin/Profil";
import { ScanQr } from "../pages/admin/ScanQr";
import { Laporan } from "../pages/admin/Laporan";

const RoleFallback = () => {
  const role = localStorage.getItem("role");
  return <Navigate to={dashboardPath[role] || "/login"} replace />;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />

      {/* Admin */}
      <Route element={<ProtectRoutes />}>
        <Route path="/admin" element={<AppLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="*" element={<AdminRoutes />} />
        </Route>
      </Route>

      {/* Pemilik (sementara halaman sederhana) */}
      <Route element={<ProtectRoutes />}>
        <Route path="/pemilik" element={<AppLayout />}>
          <Route
            path="dashboard"
            element={<Dashboard />}
          />
          <Route
            path="profil"
            element={<Profil />}
          />
          <Route path="produk" element={<Produk />} />
          <Route path="laporan" element={<Laporan />} />
          <Route path="*" element={<Navigate to="/pemilik/dashboard" replace />} />
        </Route>
      </Route>

      {/* Kepala Gudang (sementara halaman sederhana) */}
      <Route element={<ProtectRoutes />}>
        <Route path="/gudang" element={<AppLayout />}>
          <Route
            path="dashboard"
            element={<Dashboard />}
          />
          <Route path="barang-masuk" element={<BarangMasuk />} />
          <Route path="stok-keluar" element={<BarangKeluar />} />
          <Route path="produk" element={<Produk />} />
          <Route path="produk/cetak-qr" element={<CetakLabelQr />} />
          <Route path="supplier" element={<Supplier />} />
          <Route path="scan" element={<ScanQr />} />
          <Route path="laporan" element={<Laporan />} />
          <Route
            path="profil"
            element={<Profil />}
          />
          <Route path="*" element={<Navigate to="/gudang/dashboard" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<RoleFallback />} />
    </Routes>
  );
};

export default AppRoutes;
