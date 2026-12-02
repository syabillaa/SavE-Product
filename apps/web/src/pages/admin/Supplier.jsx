import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { can } from "../../auth/permissions";
import { useData } from "../../context/DataProvider";
import { Toast } from "../../components/Toast";
import { ModalDialog } from "../../components/ModalDialog";

const formKosong = { kodeSupplier: "", namaSupplier: "", kontak: "", alamat: "" };
const card = "neu-card neu-card-static p-6";
const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-[#e9edf5] px-4 py-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-600";
const buttonClass =
  "rounded-xl bg-[#e9edf5] px-4 py-2 text-sm font-semibold text-slate-800 shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";

export const Supplier = () => {
  const { suppliers, listSuppliers, createSupplier, updateSupplier, deleteSupplier } = useData();
  const role = localStorage.getItem("role") || "admin";
  const bolehLihat = can(role, "supplier", "view");
  const bolehTambah = can(role, "supplier", "create");
  const bolehUbah = can(role, "supplier", "update");
  const bolehHapus = can(role, "supplier", "delete");
  const [daftar, setDaftar] = useState([]);
  const [cari, setCari] = useState("");
  const [form, setForm] = useState(formKosong);
  const [editKode, setEditKode] = useState(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [supplierHapus, setSupplierHapus] = useState(null);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const tutupToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    let aktif = true;
    listSuppliers()
      .then((items) => {
        if (aktif) setDaftar(items);
      })
      .catch((err) => {
        console.error("Gagal memuat supplier:", err);
        if (aktif) setToast({ type: "error", message: "Data supplier gagal dimuat." });
      });
    return () => { aktif = false; };
  }, [suppliers, listSuppliers]);

  if (!bolehLihat) {
    return <p className="p-6 text-slate-700">Kamu tidak memiliki akses ke data supplier.</p>;
  }

  const hasilCari = daftar.filter((item) =>
    `${item.kodeSupplier} ${item.namaSupplier} ${item.kontak}`
      .toLowerCase()
      .includes(cari.toLowerCase()),
  );

  const bukaTambah = () => {
    setEditKode(null);
    setForm(formKosong);
    setError("");
    setModalTerbuka(true);
  };

  const bukaEdit = (item) => {
    setEditKode(item.kodeSupplier);
    setForm({ ...item });
    setError("");
    setModalTerbuka(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value.trim()]),
    );
    if (Object.values(data).some((value) => !value)) {
      setError("Semua kolom wajib diisi.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (editKode) {
        await updateSupplier(editKode, {
          namaSupplier: data.namaSupplier,
          kontak: data.kontak,
          alamat: data.alamat,
        });
        setToast({ type: "success", message: "Supplier berhasil diperbarui." });
      } else {
        await createSupplier(data);
        setToast({ type: "success", message: "Supplier berhasil ditambahkan." });
      }
      setModalTerbuka(false);
    } catch (err) {
      setError(err.message || "Supplier gagal disimpan.");
    } finally {
      setLoading(false);
    }
  };

  const hapus = async () => {
    if (!supplierHapus) return;
    setLoading(true);
    try {
      await deleteSupplier(supplierHapus.kodeSupplier);
      setToast({ type: "success", message: "Supplier berhasil dihapus." });
      setSupplierHapus(null);
    } catch (err) {
      setToast({ type: "error", message: err.message || "Supplier gagal dihapus." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full space-y-6 bg-[#e9edf5] p-6">
      <Toast message={toast?.message} type={toast?.type} onClose={tutupToast} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-2xl font-extrabold text-slate-900">Data Supplier</h1><p className="text-sm text-slate-600">Kepala gudang dapat melihat daftar supplier.</p></div>
        {bolehTambah && <button type="button" onClick={bukaTambah} className="neu-btn-primary px-4 py-2 text-sm font-semibold"><Plus className="mr-2 inline h-4 w-4" />Tambah Supplier</button>}
      </div>

      <section className={card}>
        <label className="mb-4 block max-w-sm text-sm font-semibold">Cari Supplier
          <div className="relative mt-2"><Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input aria-label="Cari kode, nama, atau kontak supplier" value={cari} onChange={(event) => setCari(event.target.value)} className={`${fieldClass} pl-10`} placeholder="Kode, nama, kontak" /></div>
        </label>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-300 text-xs uppercase text-slate-600"><tr><th className="p-3">Kode</th><th className="p-3">Nama Supplier</th><th className="p-3">Kontak</th><th className="p-3">Alamat</th>{(bolehUbah || bolehHapus) && <th className="p-3">Aksi</th>}</tr></thead>
            <tbody className="divide-y divide-slate-300 text-slate-800">
              {hasilCari.map((item) => <tr key={item.kodeSupplier}><td className="p-3 font-semibold">{item.kodeSupplier}</td><td className="p-3">{item.namaSupplier}</td><td className="p-3">{item.kontak}</td><td className="p-3">{item.alamat}</td>{(bolehUbah || bolehHapus) && <td className="p-3"><div className="flex gap-2">{bolehUbah && <button type="button" onClick={() => bukaEdit(item)} aria-label={`Ubah ${item.namaSupplier}`} className={buttonClass}><Pencil className="h-4 w-4" /></button>}{bolehHapus && <button type="button" onClick={() => setSupplierHapus(item)} aria-label={`Hapus ${item.namaSupplier}`} className={`${buttonClass} text-red-700`}><Trash2 className="h-4 w-4" /></button>}</div></td>}</tr>)}
              {hasilCari.length === 0 && <tr><td colSpan={bolehUbah || bolehHapus ? 5 : 4} className="p-8 text-center text-slate-600">{daftar.length ? "Supplier tidak ditemukan." : "Belum ada data supplier."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {modalTerbuka && (
        <ModalDialog onClose={() => { if (!loading) setModalTerbuka(false); }} labelledBy="supplier-form-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleSubmit} className={`${card} w-full max-w-lg`}>
            <h2 id="supplier-form-title" className="mb-5 text-xl font-bold">{editKode ? "Ubah Supplier" : "Tambah Supplier"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {[["kodeSupplier", "Kode Supplier"], ["namaSupplier", "Nama Supplier"], ["kontak", "Kontak"], ["alamat", "Alamat"]].map(([name, label]) => <label key={name} className="space-y-2 text-sm font-semibold">{label}<input required value={form[name]} disabled={name === "kodeSupplier" && Boolean(editKode)} onChange={(event) => setForm({ ...form, [name]: event.target.value })} className={`${fieldClass} disabled:text-slate-500`} /></label>)}
            </div>
            {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
            <div className="mt-6 flex justify-end gap-3"><button type="button" disabled={loading} onClick={() => setModalTerbuka(false)} className={buttonClass}>Batal</button><button type="submit" disabled={loading} className="neu-btn-primary px-5 py-2 font-semibold disabled:opacity-60">{loading ? "Menyimpan..." : "Simpan"}</button></div>
          </form>
        </ModalDialog>
      )}

      {supplierHapus && <ModalDialog onClose={() => setSupplierHapus(null)} labelledBy="supplier-delete-title" role="alertdialog" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"><div className={`${card} w-full max-w-sm`}><h2 id="supplier-delete-title" className="text-lg font-bold">Hapus supplier?</h2><p className="mt-2 text-sm text-slate-700">{supplierHapus.namaSupplier} akan dihapus.</p><div className="mt-5 flex justify-end gap-3"><button type="button" disabled={loading} onClick={() => setSupplierHapus(null)} className={buttonClass}>Batal</button><button type="button" disabled={loading} onClick={hapus} className="neu-btn-primary bg-red-700 px-4 py-2 font-semibold">{loading ? "Menghapus..." : "Ya, hapus"}</button></div></div></ModalDialog>}
    </div>
  );
};

export default Supplier;
