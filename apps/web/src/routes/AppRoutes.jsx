import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { Login } from "../pages/auth/Login";
import ProtectRoutes from "../components/ProtectRoutes";
import HalamanSementara from "../components/HalamanSementara";
import AdminRoutes from "./AdminRoutes";
import AdminLayout from "../layout/AdminLayout";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />

      {/* Admin */}
      <Route element={<ProtectRoutes allowedRoles={["admin"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="*" element={<AdminRoutes />} />
        </Route>
      </Route>

      {/* Pemilik (sementara halaman sederhana) */}
      <Route element={<ProtectRoutes allowedRoles={["pemilik"]} />}>
        <Route
          path="/pemilik/dashboard"
          element={
            <HalamanSementara title="Dashboard Pemilik" peran="Pemilik" />
          }
        />
      </Route>

      {/* Kepala Gudang (sementara halaman sederhana) */}
      <Route element={<ProtectRoutes allowedRoles={["kepala_gudang"]} />}>
        <Route
          path="/gudang/dashboard"
          element={
            <HalamanSementara
              title="Dashboard Kepala Gudang"
              peran="Kepala Gudang"
            />
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
