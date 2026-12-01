import React, { useState } from "react";
import { Plus, Pencil, Trash2, Search, X } from "lucide-react";

const initialProducts = [
  {
    id: 1,
    kode: "MUG-001",
    nama: "Mug Custom Foto",
    kategori: "Mug",
    harga: 35000,
    stok: 48,
    minimum: 20,
  },
  {
    id: 2,
    kode: "MUG-002",
    nama: "Mug Magic Hitam",
    kategori: "Mug",
    harga: 45000,
    stok: 6,
    minimum: 15,
  },
  {
    id: 3,
    kode: "BNR-001",
    nama: "Banner 2x1 m",
    kategori: "Banner",
    harga: 80000,
    stok: 25,
    minimum: 10,
  },
  {
    id: 4,
    kode: "STK-001",
    nama: "Stiker Label Vinyl",
    kategori: "Stiker",
    harga: 2000,
    stok: 12,
    minimum: 30,
  },
  {
    id: 5,
    kode: "KRT-001",
    nama: "Kartu Nama (1 box)",
    kategori: "Cetak",
    harga: 50000,
    stok: 40,
    minimum: 10,
  },
];

const kategoriList = ["Mug", "Banner", "Stiker", "Cetak", "Lainnya"];

const emptyForm = {
  kode: "",
  nama: "",
  kategori: "Mug",
  harga: "",
  stok: "",
  minimum: "",
};

const formatRupiah = (angka) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(angka);

export const Produk = () => {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = products.filter(
    (p) =>
      p.nama.toLowerCase().includes(search.toLowerCase()) ||
      p.kode.toLowerCase().includes(search.toLowerCase()),
  );

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEdit = (product) => {
    setEditingId(product.id);
    setForm({
      kode: product.kode,
      nama: product.nama,
      kategori: product.kategori,
      harga: String(product.harga),
      stok: String(product.stok),
      minimum: String(product.minimum),
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const kode = form.kode.trim().toUpperCase();
    const nama = form.nama.trim();

    if (
      !kode ||
      !nama ||
      form.harga === "" ||
      form.stok === "" ||
      form.minimum === ""
    ) {
      setError("Semua kolom wajib diisi.");
      return;
    }

    const harga = Number(form.harga);
    const stok = Number(form.stok);
    const minimum = Number(form.minimum);

    if (harga < 0 || stok < 0 || minimum < 0) {
      setError("Harga, stok, dan minimum tidak boleh negatif.");
      return;
    }

    const kodeDipakai = products.some(
      (p) => p.kode === kode && p.id !== editingId,
    );
    if (kodeDipakai) {
      setError("Kode produk sudah dipakai.");
      return;
    }

    if (editingId) {
      setProducts(
        products.map((p) =>
          p.id === editingId
            ? {
                ...p,
                kode,
                nama,
                kategori: form.kategori,
                harga,
                stok,
                minimum,
              }
            : p,
        ),
      );
    } else {
      const newId = products.length
        ? Math.max(...products.map((p) => p.id)) + 1
        : 1;
      setProducts([
        ...products,
        {
          id: newId,
          kode,
          nama,
          kategori: form.kategori,
          harga,
          stok,
          minimum,
        },
      ]);
    }

    closeModal();
  };

  const confirmDelete = () => {
    setProducts(products.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const raised = "shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";
  const inset =
    "shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff]";
  const card =
    "rounded-3xl bg-[#e9edf5] p-6 shadow-[8px_8px_20px_#c3cad8,-8px_-8px_20px_#ffffff]";
  const inputClass =
    "w-full rounded-xl bg-[#e9edf5] px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-700 " +
    inset;
  const raisedButton =
    "rounded-xl bg-[#e9edf5] px-4 py-2 text-sm font-semibold text-slate-800 transition " +
    raised;

  return (
    <div className="min-h-full space-y-8 bg-[#e9edf5] p-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Data Barang</h1>
        <p className="text-sm text-slate-600">Kelola persediaan barang</p>
      </div>
      {/* Toolbar */}
      <div className={card + " flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"}>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau kode produk"
            className={`${inputClass} pl-9`}
          />
        </div>
        <button
          onClick={openAdd}
          className={raisedButton + " flex items-center justify-center gap-2"}
        >
          <Plus className="h-4 w-4" />
          Tambah Produk
        </button>
      </div>

      {/* Tabel */}
      <div className={card + " overflow-x-auto"}>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-xs uppercase text-slate-600">
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Nama Produk</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Harga</th>
              <th className="px-4 py-3">Stok</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-600">
                  Produk tidak ditemukan.
                </td>
              </tr>
            )}
            {filtered.map((p) => {
              const menipis = p.stok <= p.minimum;
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {p.kode}
                  </td>
                  <td className="px-4 py-3 text-slate-800">{p.nama}</td>
                  <td className="px-4 py-3 text-slate-700">{p.kategori}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {formatRupiah(p.harga)}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.stok}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        menipis
                          ? "bg-red-50 text-red-600"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      {menipis ? "Stok Menipis" : "Aman"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => openEdit(p)}
                        className="rounded-xl p-2 text-slate-600 transition hover:shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff] hover:text-blue-700"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(p)}
                        className="rounded-xl p-2 text-slate-600 transition hover:shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff] hover:text-red-600"
                        title="Hapus"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal tambah / edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className={card + " max-h-[90vh] w-full max-w-md overflow-y-auto"}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? "Edit Produk" : "Tambah Produk"}
              </h3>
              <button
                onClick={closeModal}
                className="text-slate-500 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-red-100 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">
                  Kode Produk
                </label>
                <input
                  type="text"
                  name="kode"
                  value={form.kode}
                  onChange={handleChange}
                  placeholder="Contoh: MUG-003"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">
                  Nama Produk
                </label>
                <input
                  type="text"
                  name="nama"
                  value={form.nama}
                  onChange={handleChange}
                  placeholder="Nama produk"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">
                  Kategori
                </label>
                <select
                  name="kategori"
                  value={form.kategori}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {kategoriList.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">
                  Harga (Rp)
                </label>
                <input
                  type="number"
                  name="harga"
                  min="0"
                  value={form.harga}
                  onChange={handleChange}
                  placeholder="0"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-800">
                    Stok
                  </label>
                  <input
                    type="number"
                    name="stok"
                    min="0"
                    value={form.stok}
                    onChange={handleChange}
                    placeholder="0"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-800">
                    Stok Minimum
                  </label>
                  <input
                    type="number"
                    name="minimum"
                    min="0"
                    value={form.minimum}
                    onChange={handleChange}
                    placeholder="0"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className={raisedButton}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={raisedButton + " bg-blue-700 text-white"}
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Konfirmasi hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className={card + " w-full max-w-sm"}>
            <h3 className="text-lg font-bold text-slate-900">
              Hapus Produk?
            </h3>
            <p className="mt-2 text-sm text-slate-700">
              Produk <span className="font-medium">{deleteTarget.nama}</span>{" "}
              akan dihapus permanen.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className={raisedButton}
              >
                Batal
              </button>
              <button
                onClick={confirmDelete}
                className={raisedButton + " text-red-700"}
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Produk;
