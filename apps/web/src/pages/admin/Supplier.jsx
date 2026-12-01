import React, { useState } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";

// DATA CONTOH: nanti diganti dengan data dari API
const dataContoh = [
  {
    kodeSupplier: "SUP-001",
    namaSupplier: "Supplier Contoh A",
    kontak: "Kontak A",
    alamat: "Alamat A",
  },
  {
    kodeSupplier: "SUP-002",
    namaSupplier: "Supplier Contoh B",
    kontak: "Kontak B",
    alamat: "Alamat B",
  },
];

const formKosong = {
  kodeSupplier: "",
  namaSupplier: "",
  kontak: "",
  alamat: "",
};

const kolomForm = [
  { name: "kodeSupplier", label: "Kode Supplier" },
  { name: "namaSupplier", label: "Nama Supplier" },
  { name: "kontak", label: "Kontak" },
  { name: "alamat", label: "Alamat" },
];

const raised = "shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";
const inset = "shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff]";
const card =
  "rounded-3xl bg-[#e9edf5] p-6 shadow-[8px_8px_20px_#c3cad8,-8px_-8px_20px_#ffffff]";
const input = `w-full rounded-xl bg-[#e9edf5] px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-700 ${inset}`;
const tombolBiru = `flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white ${raised}`;
const tombolPutih = `rounded-xl bg-[#e9edf5] px-5 py-3 text-sm font-bold text-slate-900 ${raised}`;

export const Supplier = () => {
  const [suppliers, setSuppliers] = useState(dataContoh);
  const [cari, setCari] = useState("");
  const [form, setForm] = useState(formKosong);
  const [tampilForm, setTampilForm] = useState(false);
  const [kodeEdit, setKodeEdit] = useState(null); // null = mode tambah
  const [error, setError] = useState("");

  const hasilCari = suppliers.filter((s) =>
    `${s.kodeSupplier} ${s.namaSupplier}`
      .toLowerCase()
      .includes(cari.toLowerCase()),
  );

  const bukaTambah = () => {
    setForm(formKosong);
    setKodeEdit(null);
    setError("");
    setTampilForm(true);
  };

  const bukaEdit = (supplier) => {
    setForm(supplier);
    setKodeEdit(supplier.kodeSupplier);
    setError("");
    setTampilForm(true);
  };

  const tutupForm = () => {
    setTampilForm(false);
    setError("");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const data = {
      kodeSupplier: form.kodeSupplier.trim().toUpperCase(),
      namaSupplier: form.namaSupplier.trim(),
      kontak: form.kontak.trim(),
      alamat: form.alamat.trim(),
    };

    if (Object.values(data).some((nilai) => !nilai)) {
      setError("Semua kolom wajib diisi.");
      return;
    }

    if (kodeEdit === null) {
      if (suppliers.some((s) => s.kodeSupplier === data.kodeSupplier)) {
        setError("Kode supplier sudah dipakai.");
        return;
      }
      setSuppliers([...suppliers, data]);
    } else {
      setSuppliers(
        suppliers.map((s) => (s.kodeSupplier === kodeEdit ? data : s)),
      );
    }

    tutupForm();
  };

  const handleHapus = (supplier) => {
    if (!window.confirm(`Hapus ${supplier.namaSupplier}?`)) return;
    setSuppliers(
      suppliers.filter((s) => s.kodeSupplier !== supplier.kodeSupplier),
    );
    if (kodeEdit === supplier.kodeSupplier) tutupForm();
  };

  return (
    <div className="min-h-screen space-y-8 bg-[#e9edf5] p-6">
      {/* Judul */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Data Supplier
          </h1>
          <p className="text-sm text-slate-600">
            Data contoh, perubahan belum tersimpan ke database
          </p>
        </div>
        <button type="button" onClick={bukaTambah} className={tombolBiru}>
          <Plus className="h-4 w-4" />
          Tambah Supplier
        </button>
      </div>

      {/* Form tambah / ubah */}
      {tampilForm && (
        <form onSubmit={handleSubmit} className={card}>
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            {kodeEdit === null ? "Tambah Supplier" : "Ubah Supplier"}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            {kolomForm.map(({ name, label }) => (
              <label
                key={name}
                className="space-y-2 text-sm font-semibold text-slate-800"
              >
                <span>{label}</span>
                <input
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  readOnly={name === "kodeSupplier" && kodeEdit !== null}
                  className={`${input} read-only:text-slate-500`}
                />
              </label>
            ))}
          </div>

          {error && (
            <p role="alert" className="mt-4 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <div className="mt-6 flex gap-3">
            <button type="submit" className={tombolBiru}>
              Simpan
            </button>
            <button type="button" onClick={tutupForm} className={tombolPutih}>
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Daftar supplier */}
      <div className={card}>
        <div className="relative mb-5 max-w-sm">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-500" />
          <input
            type="search"
            aria-label="Cari supplier"
            placeholder="Cari kode atau nama..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={`${input} pl-11`}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-slate-600">
              <tr>
                <th className="p-3">Kode</th>
                <th className="p-3">Nama Supplier</th>
                <th className="p-3">Kontak</th>
                <th className="p-3">Alamat</th>
                <th className="p-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="text-slate-900">
              {hasilCari.map((s) => (
                <tr key={s.kodeSupplier} className="border-t border-slate-300">
                  <td className="p-3 font-semibold">{s.kodeSupplier}</td>
                  <td className="p-3">{s.namaSupplier}</td>
                  <td className="p-3">{s.kontak}</td>
                  <td className="p-3">{s.alamat}</td>
                  <td className="p-3">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => bukaEdit(s)}
                        aria-label={`Ubah ${s.namaSupplier}`}
                        className={`rounded-lg p-2 text-blue-700 ${raised}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHapus(s)}
                        aria-label={`Hapus ${s.namaSupplier}`}
                        className={`rounded-lg p-2 text-slate-900 ${raised}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {hasilCari.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-600">
                    Supplier tidak ditemukan.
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
