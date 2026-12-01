import React, { useState } from "react";
import { Save } from "lucide-react";

// DATA CONTOH: nanti diganti dengan data dari API
const daftarBarang = [
  "Mug",
  "Dus Mug",
  "Kertas Sublim",
  "Kertas Foto 230 gsm",
  "Kertas Foto 260 gsm",
  "Kertas A4 80 gsm",
  "Kertas F4 80 gsm",
  "Tinta Sublim CMYK",
  "Tinta Bulk CMYK",
  "Lakban Bening 200y",
  "Lakban Fragile 300y",
  "Bubble Wrap",
].map((namaBarang, i) => ({
  kodeBarang: `BRG-${String(i + 1).padStart(3, "0")}`,
  namaBarang,
}));

const daftarSupplier = [
  { kodeSupplier: "SUP-001", namaSupplier: "Supplier Contoh A" },
  { kodeSupplier: "SUP-002", namaSupplier: "Supplier Contoh B" },
];

// Tanggal hari ini sesuai jam komputer (format YYYY-MM-DD)
const hariIni = () => new Date().toLocaleDateString("en-CA");

const formKosong = () => ({
  tanggal: hariIni(),
  kodeBarang: "",
  kodeSupplier: "",
  jumlah: "",
  keterangan: "",
});

const raised = "shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";
const inset = "shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff]";
const card =
  "rounded-3xl bg-[#e9edf5] p-6 shadow-[8px_8px_20px_#c3cad8,-8px_-8px_20px_#ffffff]";
const input = `w-full rounded-xl bg-[#e9edf5] px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-700 ${inset}`;
const labelStyle = "space-y-2 text-sm font-semibold text-slate-800";

export const BarangMasuk = () => {
  const [riwayat, setRiwayat] = useState([]);
  const [form, setForm] = useState(formKosong);
  const [error, setError] = useState("");

  const namaBarang = (kode) =>
    daftarBarang.find((b) => b.kodeBarang === kode)?.namaBarang;

  const namaSupplier = (kode) =>
    daftarSupplier.find((s) => s.kodeSupplier === kode)?.namaSupplier;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const jumlah = Number(form.jumlah);

    if (!form.tanggal || !form.kodeBarang || !form.kodeSupplier) {
      setError("Tanggal, barang, dan supplier wajib diisi.");
      return;
    }

    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      setError("Jumlah harus bilangan bulat lebih dari 0.");
      return;
    }

    setRiwayat([
      { ...form, id: Date.now(), jumlah, keterangan: form.keterangan.trim() },
      ...riwayat,
    ]);
    setForm(formKosong());
    setError("");
  };

  return (
    <div className="min-h-screen space-y-8 bg-[#e9edf5] p-6">
      {/* Judul */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Barang Masuk</h1>
        <p className="text-sm text-slate-600">
          Mode contoh: belum tersimpan ke database dan stok belum berubah
        </p>
      </div>

      {/* Form pencatatan */}
      <form onSubmit={handleSubmit} noValidate className={card}>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Catat Barang Masuk
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <label className={labelStyle}>
            <span>Tanggal</span>
            <input
              type="date"
              name="tanggal"
              value={form.tanggal}
              onChange={handleChange}
              className={input}
            />
          </label>

          <label className={labelStyle}>
            <span>Barang</span>
            <select
              name="kodeBarang"
              value={form.kodeBarang}
              onChange={handleChange}
              className={input}
            >
              <option value="">Pilih barang</option>
              {daftarBarang.map((b) => (
                <option key={b.kodeBarang} value={b.kodeBarang}>
                  {b.kodeBarang} - {b.namaBarang}
                </option>
              ))}
            </select>
          </label>

          <label className={labelStyle}>
            <span>Supplier</span>
            <select
              name="kodeSupplier"
              value={form.kodeSupplier}
              onChange={handleChange}
              className={input}
            >
              <option value="">Pilih supplier</option>
              {daftarSupplier.map((s) => (
                <option key={s.kodeSupplier} value={s.kodeSupplier}>
                  {s.namaSupplier}
                </option>
              ))}
            </select>
          </label>

          <label className={labelStyle}>
            <span>Jumlah</span>
            <input
              type="number"
              name="jumlah"
              min="1"
              step="1"
              value={form.jumlah}
              onChange={handleChange}
              className={input}
            />
          </label>

          <label className={`${labelStyle} md:col-span-2`}>
            <span>Keterangan (opsional)</span>
            <input
              name="keterangan"
              value={form.keterangan}
              onChange={handleChange}
              className={input}
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          className={`mt-6 flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white ${raised}`}
        >
          <Save className="h-4 w-4" />
          Simpan
        </button>
      </form>

      {/* Riwayat */}
      <div className={card}>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Riwayat Barang Masuk
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-slate-600">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Barang</th>
                <th className="p-3">Supplier</th>
                <th className="p-3">Jumlah</th>
                <th className="p-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="text-slate-900">
              {riwayat.map((r) => (
                <tr key={r.id} className="border-t border-slate-300">
                  <td className="p-3">{r.tanggal}</td>
                  <td className="p-3">{namaBarang(r.kodeBarang)}</td>
                  <td className="p-3">{namaSupplier(r.kodeSupplier)}</td>
                  <td className="p-3 font-bold text-blue-700">+{r.jumlah}</td>
                  <td className="p-3">{r.keterangan || "-"}</td>
                </tr>
              ))}

              {riwayat.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-600">
                    Belum ada catatan barang masuk.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
