import React from "react";
import {
  Package,
  ClipboardList,
  AlertTriangle,
  PackageMinus,
} from "lucide-react";

const stats = [
  {
    label: "Total Produk",
    value: 48,
    icon: Package,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    label: "Pesanan Baru",
    value: 12,
    icon: ClipboardList,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    label: "Stok Menipis",
    value: 5,
    icon: AlertTriangle,
    color: "bg-amber-50 text-amber-600",
  },
  {
    label: "Stok Keluar Hari Ini",
    value: 27,
    icon: PackageMinus,
    color: "bg-rose-50 text-rose-600",
  },
];

const lowStock = [
  { nama: "Mug Polos Putih 11oz", stok: 8, minimum: 20 },
  { nama: "Kertas Art Paper A3", stok: 15, minimum: 50 },
  { nama: "Tinta Cyan", stok: 3, minimum: 10 },
  { nama: "Kertas Sticker Vinyl", stok: 12, minimum: 30 },
  { nama: "Mug Magic Hitam", stok: 6, minimum: 15 },
];

const recentOrders = [
  {
    id: "PSN-0012",
    pelanggan: "Andi Saputra",
    produk: "Mug Custom Foto",
    jumlah: 24,
    status: "Diproses",
  },
  {
    id: "PSN-0011",
    pelanggan: "CV Maju Jaya",
    produk: "Banner 2x1 m",
    jumlah: 3,
    status: "Selesai",
  },
  {
    id: "PSN-0010",
    pelanggan: "Siti Rahma",
    produk: "Stiker Label",
    jumlah: 200,
    status: "Menunggu",
  },
  {
    id: "PSN-0009",
    pelanggan: "Rudi Hartono",
    produk: "Mug Magic Custom",
    jumlah: 12,
    status: "Diproses",
  },
];

const statusStyle = {
  Menunggu: "bg-[#e9edf5] text-slate-600",
  Diproses: "bg-blue-700 text-white",
  Selesai: "bg-emerald-100 text-emerald-700",
};

const card =
  "rounded-3xl bg-[#e9edf5] p-6 shadow-[8px_8px_20px_#c3cad8,-8px_-8px_20px_#ffffff]";
const metricCard = card + " flex items-center gap-4";

export const Dashboard = () => {
  return (
    <div className="min-h-full space-y-8 bg-[#e9edf5] p-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-600">Ringkasan kondisi persediaan</p>
      </div>

      {/* Kartu ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className={metricCard}
          >
            <div className={`rounded-lg p-3 ${color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{label}</p>
              <p className="text-2xl font-bold text-gray-800">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Stok menipis */}
        <div className={card}>
          <h3 className="mb-4 text-lg font-bold text-slate-900">
            Stok Menipis
          </h3>
          <ul className="divide-y divide-slate-300">
            {lowStock.map((item) => (
              <li
                key={item.nama}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.nama}
                  </p>
                  <p className="text-xs text-slate-600">
                    Minimum: {item.minimum}
                  </p>
                </div>
                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                  Sisa {item.stok}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Pesanan terbaru */}
        <div className={card}>
          <h3 className="mb-4 text-lg font-bold text-slate-900">
            Pesanan Terbaru
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-600">
                <tr className="border-b border-slate-300 text-xs uppercase">
                  <th className="pb-2 pr-3">ID</th>
                  <th className="pb-2 pr-3">Pelanggan</th>
                  <th className="pb-2 pr-3">Produk</th>
                  <th className="pb-2 pr-3">Jml</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 text-slate-900">
                {recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-3 font-semibold text-slate-900">
                      {o.id}
                    </td>
                    <td className="py-3 pr-3 text-slate-700">{o.pelanggan}</td>
                    <td className="py-3 pr-3 text-slate-700">{o.produk}</td>
                    <td className="py-3 pr-3 text-slate-700">{o.jumlah}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[o.status]}`}
                      >
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
