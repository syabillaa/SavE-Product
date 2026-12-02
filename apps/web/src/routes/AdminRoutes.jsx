import { Routes, Route, Navigate } from "react-router-dom";
import { Dashboard } from "../pages/admin/Dashboard";
import { Produk } from "../pages/admin/Produk";
import { Supplier } from "../pages/admin/Supplier";
import { BarangMasuk } from "../pages/admin/BarangMasuk";
import { BarangKeluar } from "../pages/admin/BarangKeluar";
import { Profil } from "../pages/admin/Profil";
import { Laporan } from "../pages/admin/Laporan";
import { CetakLabelQr } from "../pages/admin/CetakLabelQr";
import { ScanQr } from "../pages/admin/ScanQr";

const AdminRoutes = () => {
  return (
    <Routes>
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="produk/cetak-qr" element={<CetakLabelQr />} />
      <Route path="produk" element={<Produk />} />
      <Route path="supplier" element={<Supplier />} />
      <Route path="barang-masuk" element={<BarangMasuk />} />
      <Route path="stok-keluar" element={<BarangKeluar />} />
      <Route path="scan" element={<ScanQr />} />
      <Route path="laporan" element={<Laporan />} />
      <Route path="profil" element={<Profil />} />

      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
};

export default AdminRoutes;
