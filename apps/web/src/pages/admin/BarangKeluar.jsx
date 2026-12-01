import React, { useState } from "react";
import { Save } from "lucide-react";

// DATA CONTOH: nama barang dan stok nanti diambil dari API
const stokContoh = [
  ["Mug", 40],
  ["Dus Mug", 35],
  ["Kertas Sublim", 28],
  ["Kertas Foto 230 gsm", 18],
  ["Kertas Foto 260 gsm", 4],
  ["Kertas A4 80 gsm", 50],
  ["Kertas F4 80 gsm", 32],
  ["Tinta Sublim CMYK", 3],
  ["Tinta Bulk CMYK", 12],
  ["Lakban Bening 200y", 24],
  ["Lakban Fragile 300y", 5],
  ["Bubble Wrap", 9],
].map(([namaBarang, stok], i) => ({
  kodeBarang: `BRG-${String(i + 1).padStart(3, "0")}`,
  namaBarang,
  stok,
}));

// Tanggal hari ini sesuai jam komputer (format YYYY-MM-DD)
const hariIni = () => new Date().toLocaleDateString("en-CA");

const formKosong = () => ({
  tanggal: hariIni(),
  kodeBarang: "",
  jumlah: "",
  keterangan: "",
});

const raised = "shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";
const inset = "shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff]";
const card =
  "rounded-3xl bg-[#e9edf5] p-6 shadow-[8px_8px_20px_#c3cad8,-8px_-8px_20px_#ffffff]";
const input = `w-full rounded-xl bg-[#e9edf5] px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-700 ${inset}`;
const labelStyle = "space-y-2 text-sm font-semibold text-slate-800";

export const BarangKeluar = () => {
  const [barang, setBarang] = useState(stokContoh);
  const [riwayat, setRiwayat] = useState([]);
  const [form, setForm] = useState(formKosong);
  const [error, setError] = useState("");

  const barangDipilih = barang.find((b) => b.kodeBarang === form.kodeBarang);

  const namaBarang = (kode) =>
    barang.find((b) => b.kodeBarang === kode)?.namaBarang;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const jumlah = Number(form.jumlah);

    if (!form.tanggal || !barangDipilih) {
      setError("Tanggal dan barang wajib diisi.");
      return;
    }

    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      setError("Jumlah harus bilangan bulat lebih dari 0.");
      return;
    }

    if (jumlah > barangDipilih.stok) {
      setError(`Stok tidak cukup. Stok tersedia: ${barangDipilih.stok}.`);
      return;
    }

    setBarang(
      barang.map((b) =>
        b.kodeBarang === form.kodeBarang ? { ...b, stok: b.stok - jumlah } : b,
      ),
    );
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
        <h1 className="text-2xl font-extrabold text-slate-900">
          Barang Keluar
        </h1>
        <p className="text-sm text-slate-600">
          Mode contoh: stok dan riwayat belum tersimpan ke database
        </p>
      </div>

      {/* Form pencatatan */}
      <form onSubmit={handleSubmit} noValidate className={card}>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Catat Barang Keluar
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
              {barang.map((b) => (
                <option key={b.kodeBarang} value={b.kodeBarang}>
                  {b.kodeBarang} - {b.namaBarang}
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

          <label className={labelStyle}>
            <span>Keterangan (opsional)</span>
            <input
              name="keterangan"
              value={form.keterangan}
              onChange={handleChange}
              className={input}
            />
          </label>
        </div>

        {barangDipilih && (
          <p
            className={`mt-4 text-sm font-semibold ${
              barangDipilih.stok <= 5 ? "text-red-700" : "text-blue-700"
            }`}
          >
            Stok tersedia: {barangDipilih.stok}
            {barangDipilih.stok <= 5 && " (stok menipis)"}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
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
          Riwayat Barang Keluar
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-slate-600">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Barang</th>
                <th className="p-3">Jumlah</th>
                <th className="p-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="text-slate-900">
              {riwayat.map((r) => (
                <tr key={r.id} className="border-t border-slate-300">
                  <td className="p-3">{r.tanggal}</td>
                  <td className="p-3">{namaBarang(r.kodeBarang)}</td>
                  <td className="p-3 font-bold">-{r.jumlah}</td>
                  <td className="p-3">{r.keterangan || "-"}</td>
                </tr>
              ))}

              {riwayat.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-slate-600">
                    Belum ada catatan barang keluar.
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
