import { useState } from "react";
import { Save } from "lucide-react";
import { MIN_STOK } from "../../config/stok";
import { useData } from "../../context/DataProvider";
import { Toast } from "../../components/Toast";

const hariIni = () => new Date().toLocaleDateString("en-CA");
const tanggalIndonesia = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const fieldClass =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-[#e9edf5] px-4 py-2.5 text-base text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-600";
const labelClass = "block space-y-2 text-sm font-semibold text-slate-700";
const errorClass = "mt-1.5 text-sm font-semibold text-red-700";
const formAwal = (kodeBarang = "") => ({
  tanggal: hariIni(),
  kodeBarang,
  kodeSupplier: "",
  jumlah: "",
  keterangan: "",
});

function formatTanggal(tanggal) {
  const date = new Date(`${tanggal}T00:00:00`);
  return Number.isNaN(date.getTime()) ? tanggal : tanggalIndonesia.format(date);
}

export function TransaksiBarang({ jenis, kodeAwal = "", onSelesai }) {
  const masuk = jenis === "masuk";
  const {
    barang,
    suppliers,
    barangMasuk,
    barangKeluar,
    profiles,
    catatBarangMasuk,
    catatBarangKeluar,
  } = useData();
  const [form, setForm] = useState(() => formAwal(kodeAwal));
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = barang.find((item) => item.kodeBarang === form.kodeBarang);
  const history = masuk ? barangMasuk : barangKeluar;
  const role = localStorage.getItem("role") || "admin";
  const userId = profiles.find((profile) => profile.role === role)?.id;
  const card = "neu-card neu-card-static p-6";

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const updateJumlah = (delta) => {
    const current = Number.parseInt(form.jumlah, 10);
    const next = Math.max(1, (Number.isInteger(current) ? current : 1) + delta);
    setForm((value) => ({ ...value, jumlah: String(next) }));
    setErrors((value) => ({ ...value, jumlah: "" }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const nextErrors = {};
    if (!form.kodeBarang) nextErrors.kodeBarang = "Pilih barang.";
    if (!form.tanggal) nextErrors.tanggal = "Tanggal wajib diisi.";
    if (masuk && !form.kodeSupplier) {
      nextErrors.kodeSupplier = "Pilih supplier.";
    }
    const jumlah = Number(form.jumlah);
    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      nextErrors.jumlah = "Jumlah harus bilangan bulat lebih dari 0.";
    }

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const operation = masuk ? catatBarangMasuk : catatBarangKeluar;
      const result = await operation({ ...form, userId });
      if (!masuk && result.barang.stok <= MIN_STOK) {
        setToast(
          `Stok ${result.barang.namaBarang} tinggal ${result.barang.stok} ${result.barang.satuan}`,
        );
      } else {
        setToast(
          masuk
            ? "Barang masuk berhasil dicatat."
            : "Barang keluar berhasil dicatat.",
        );
      }
      setForm(formAwal());
      onSelesai?.();
    } catch (cause) {
      setErrors({
        jumlah:
          cause instanceof Error
            ? cause.message
            : "Transaksi gagal disimpan.",
      });
    } finally {
      setSaving(false);
    }
  };

  const namaBarang = (kode) =>
    barang.find((item) => item.kodeBarang === kode)?.namaBarang || kode;
  const namaSupplier = (kode) =>
    suppliers.find((item) => item.kodeSupplier === kode)?.namaSupplier || "-";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Barang {masuk ? "Masuk" : "Keluar"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Catat pergerakan stok barang.
        </p>
      </header>

      <form onSubmit={submit} noValidate className={`${card} space-y-6`}>
        <h2 className="text-xl font-bold text-slate-900">
          Catat Barang {masuk ? "Masuk" : "Keluar"}
        </h2>

        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <label className={labelClass}>
            <span>Barang</span>
            <select
              name="kodeBarang"
              value={form.kodeBarang}
              onChange={update}
              aria-invalid={Boolean(errors.kodeBarang)}
              aria-describedby={errors.kodeBarang ? "error-barang" : undefined}
              className={fieldClass}
            >
              <option value="">Pilih barang</option>
              {[...barang]
                .sort((a, b) => a.kodeBarang.localeCompare(b.kodeBarang))
                .map((item) => (
                  <option key={item.kodeBarang} value={item.kodeBarang}>
                    {item.kodeBarang} — {item.namaBarang}
                  </option>
                ))}
            </select>
            {!masuk && selected && (
              <span
                className={`text-sm ${
                  selected.stok <= MIN_STOK
                    ? "font-semibold text-red-700"
                    : "text-slate-700"
                }`}
              >
                Stok sekarang: {selected.stok} {selected.satuan}
                {selected.stok <= MIN_STOK
                  ? ` · menipis (minimum ${MIN_STOK})`
                  : ""}
              </span>
            )}
            {errors.kodeBarang && (
              <span id="error-barang" className={errorClass} role="alert">
                {errors.kodeBarang}
              </span>
            )}
          </label>

          {masuk && (
            <label className={labelClass}>
              <span>
                Supplier <span className="text-red-700">(wajib)</span>
              </span>
              <select
                name="kodeSupplier"
                value={form.kodeSupplier}
                onChange={update}
                aria-invalid={Boolean(errors.kodeSupplier)}
                aria-describedby={
                  errors.kodeSupplier ? "error-supplier" : undefined
                }
                className={fieldClass}
              >
                <option value="">Pilih supplier</option>
                {suppliers.map((item) => (
                  <option key={item.kodeSupplier} value={item.kodeSupplier}>
                    {item.namaSupplier}
                  </option>
                ))}
              </select>
              {errors.kodeSupplier && (
                <span id="error-supplier" className={errorClass} role="alert">
                  {errors.kodeSupplier}
                </span>
              )}
            </label>
          )}

          <label className={labelClass}>
            <span>Jumlah</span>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                onClick={() => updateJumlah(-1)}
                className="neu-btn h-11 w-11 shrink-0 text-lg font-bold"
              >
                −
              </button>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                name="jumlah"
                value={form.jumlah}
                onChange={update}
                aria-invalid={Boolean(errors.jumlah)}
                aria-describedby={errors.jumlah ? "error-jumlah" : undefined}
                className={`${fieldClass} text-center`}
              />
              <button
                type="button"
                aria-label="Tambah jumlah"
                onClick={() => updateJumlah(1)}
                className="neu-btn h-11 w-11 shrink-0 text-lg font-bold"
              >
                +
              </button>
            </div>
            {errors.jumlah && (
              <span id="error-jumlah" className={errorClass} role="alert">
                {errors.jumlah}
              </span>
            )}
          </label>

          <label className={labelClass}>
            <span>Tanggal</span>
            <input
              type="date"
              name="tanggal"
              value={form.tanggal}
              onChange={update}
              aria-invalid={Boolean(errors.tanggal)}
              aria-describedby={errors.tanggal ? "error-tanggal" : undefined}
              className={fieldClass}
            />
            {errors.tanggal && (
              <span id="error-tanggal" className={errorClass} role="alert">
                {errors.tanggal}
              </span>
            )}
          </label>

          <label className={`${labelClass} sm:col-span-2`}>
            <span>Keterangan</span>
            <input
              name="keterangan"
              value={form.keterangan}
              onChange={update}
              className={fieldClass}
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="neu-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-bold disabled:cursor-wait disabled:opacity-60"
          >
            <Save aria-hidden="true" className="h-4 w-4" />
            {saving ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </form>

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold text-slate-900">
          Riwayat Barang {masuk ? "Masuk" : "Keluar"}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-300 text-slate-700">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Jenis</th>
                <th className="p-3">Kode</th>
                <th className="p-3">Barang</th>
                {masuk && <th className="p-3">Supplier</th>}
                <th className="p-3 text-right">Jumlah</th>
                <th className="p-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-800">
              {history.map((row) => (
                <tr key={row.id} className="border-t border-slate-300">
                  <td className="p-3">{formatTanggal(row.tanggal)}</td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        masuk
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-200 text-slate-800"
                      }`}
                    >
                      {masuk ? "Masuk" : "Keluar"}
                    </span>
                  </td>
                  <td className="p-3">{row.kodeBarang}</td>
                  <td className="p-3">{namaBarang(row.kodeBarang)}</td>
                  {masuk && (
                    <td className="p-3">{namaSupplier(row.kodeSupplier)}</td>
                  )}
                  <td className="p-3 text-right font-bold tabular-nums">
                    {masuk ? "+" : "−"}
                    {row.jumlah}
                  </td>
                  <td className="p-3">{row.keterangan || "-"}</td>
                </tr>
              ))}
              {!history.length && (
                <tr>
                  <td
                    colSpan={masuk ? 7 : 6}
                    className="p-8 text-center text-slate-600"
                  >
                    Belum ada catatan barang {masuk ? "masuk" : "keluar"}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
