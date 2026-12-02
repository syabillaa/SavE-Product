import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PackagePlus, Pencil, Printer, Search, Trash2 } from "lucide-react";
import { can, getMenuLabel, getRolePrefix } from "../../auth/permissions";
import { MIN_STOK } from "../../config/stok";
import { useData } from "../../context/DataProvider";
import { QRDialog } from "../../components/QRDialog";
import { Toast } from "../../components/Toast";
import { ModalDialog } from "../../components/ModalDialog";

const formKosong = {
  kodeBarang: "",
  namaBarang: "",
  kategori: "",
  satuan: "",
  stok: "",
  minimumStok: String(MIN_STOK),
};

const card = "neu-card neu-card-static p-6";
const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-[#e9edf5] px-4 py-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-600";
const buttonClass =
  "rounded-xl bg-[#e9edf5] px-4 py-2 text-sm font-semibold text-slate-800 shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";
const kategoriStandar = ["Produk Mug", "Kertas", "Tinta", "Lakban", "Pelindung Paket"];

export const Produk = () => {
  const {
    barang,
    listBarang,
    createBarang,
    updateBarang,
    deleteBarang,
  } = useData();
  const role = localStorage.getItem("role") || "admin";
  const prefix = getRolePrefix(role);
  const bolehTambah = can(role, "produk", "create");
  const bolehUbah = can(role, "produk", "update");
  const bolehHapus = can(role, "produk", "delete");
  const [daftar, setDaftar] = useState([]);
  const [cari, setCari] = useState("");
  const [form, setForm] = useState(formKosong);
  const [editKode, setEditKode] = useState(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [barangHapus, setBarangHapus] = useState(null);
  const [qrBarang, setQrBarang] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const tutupToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    let aktif = true;
    listBarang()
      .then((items) => {
        if (aktif) setDaftar(items);
      })
      .catch((err) => {
        console.error("Gagal memuat barang:", err);
        if (aktif) setToast({ type: "error", message: "Data barang gagal dimuat." });
      });
    return () => {
      aktif = false;
    };
  }, [barang, listBarang]);

  const hasilCari = daftar.filter((item) =>
    `${item.kodeBarang} ${item.namaBarang} ${item.kategori}`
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
    setEditKode(item.kodeBarang);
    setForm({
      kodeBarang: item.kodeBarang,
      namaBarang: item.namaBarang,
      kategori: item.kategori,
      satuan: item.satuan,
      stok: String(item.stok),
      minimumStok: String(item.minimumStok ?? MIN_STOK),
    });
    setError("");
    setModalTerbuka(true);
  };

  const tutupModal = () => {
    if (loading) return;
    setModalTerbuka(false);
    setEditKode(null);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const namaBarang = form.namaBarang.trim();
    const kategori = form.kategori.trim();
    const satuan = form.satuan.trim();
    const stok = Number(form.stok);
    const minimumStok = Number(form.minimumStok);

    if (!namaBarang || !kategori || !satuan || form.stok === "" || form.minimumStok === "") {
      setError("Semua kolom wajib diisi.");
      return;
    }
    if (![stok, minimumStok].every(Number.isFinite) || stok < 0 || minimumStok < 0 || !Number.isInteger(stok) || !Number.isInteger(minimumStok)) {
      setError("Stok dan stok minimum harus bilangan bulat nol atau lebih.");
      return;
    }
    if (!editKode && !form.kodeBarang.trim()) {
      setError("Kode barang wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const values = { namaBarang, kategori, satuan, harga: "0", stok, minimumStok };
      if (editKode) {
        await updateBarang(editKode, values);
        setToast({ type: "success", message: "Perubahan barang berhasil disimpan." });
      } else {
        await createBarang({ ...values, kodeBarang: form.kodeBarang });
        setToast({ type: "success", message: "Barang berhasil ditambahkan." });
      }
      setModalTerbuka(false);
      setEditKode(null);
    } catch (err) {
      setError(err.message || "Barang gagal disimpan.");
    } finally {
      setLoading(false);
    }
  };

  const hapusBarang = async () => {
    if (!barangHapus) return;
    setLoading(true);
    try {
      await deleteBarang(barangHapus.kodeBarang);
      setToast({ type: "success", message: "Barang berhasil dihapus." });
      setBarangHapus(null);
    } catch (err) {
      setToast({ type: "error", message: err.message || "Barang gagal dihapus." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full space-y-6 bg-[#e9edf5] p-6">
      <Toast message={toast?.message} type={toast?.type} onClose={tutupToast} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{getMenuLabel(role, "produk")}</h1>
          <p className="text-sm text-slate-600">Kelola persediaan barang</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {can(role, "produk", "printLabels") && (
            <Link to={`${prefix}/produk/cetak-qr`} className={buttonClass}>
              <Printer className="mr-2 inline h-4 w-4" /> Cetak semua label QR
            </Link>
          )}
          {bolehTambah && (
            <button type="button" onClick={bukaTambah} className="neu-btn-primary px-4 py-2 text-sm font-semibold">
              <PackagePlus className="mr-2 inline h-4 w-4" /> Tambah Barang
            </button>
          )}
        </div>
      </div>

      <section className={`${card} min-w-0 overflow-hidden`}>
        <label className="mb-4 block max-w-sm text-sm font-semibold text-slate-800">
          Cari barang
          <span className="sr-only"> berdasarkan kode, nama, atau kategori</span>
          <div className="relative mt-2">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={cari} onChange={(event) => setCari(event.target.value)} className={`${fieldClass} pl-10`} placeholder="Kode, nama, kategori" />
          </div>
        </label>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-slate-300 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">Kode</th><th className="p-3">Nama</th>
                <th className="p-3">Kategori</th><th className="p-3">Satuan</th>
                <th className="p-3">Stok</th>
                <th className="p-3">Status</th>
                <th className="sticky right-0 z-10 w-[200px] min-w-[200px] bg-[#eef2f9] p-3 shadow-[-8px_0_12px_rgba(163,177,198,.25)]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 text-slate-800">
              {hasilCari.map((item) => {
                const minimum = item.minimumStok ?? MIN_STOK;
                const menipis = item.stok <= minimum;
                return (
                  <tr key={item.kodeBarang}>
                    <td className="p-3 font-semibold">{item.kodeBarang}</td>
                    <td className="p-3">{item.namaBarang}</td><td className="p-3">{item.kategori}</td>
                    <td className="p-3">{item.satuan}</td>
                    <td className="p-3">{item.stok}</td>
                    <td className="p-3"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${menipis ? "bg-red-100 text-red-800" : "bg-blue-100 text-blue-800"}`}>{menipis ? "Menipis" : "Aman"}</span></td>
                    <td className="sticky right-0 z-10 w-[200px] min-w-[200px] bg-[#eef2f9] p-3 shadow-[-8px_0_12px_rgba(163,177,198,.25)]">
                      <div className="flex flex-nowrap gap-2">
                        {can(role, "produk", "qr") && <button type="button" onClick={() => setQrBarang(item)} className={buttonClass} aria-label={`Tampilkan QR ${item.namaBarang}`}>QR</button>}
                        {bolehUbah && <button type="button" onClick={() => bukaEdit(item)} className={buttonClass} aria-label={`Ubah ${item.namaBarang}`}><Pencil className="h-4 w-4" /></button>}
                        {bolehHapus && <button type="button" onClick={() => setBarangHapus(item)} className={`${buttonClass} text-red-700`} aria-label={`Hapus ${item.namaBarang}`}><Trash2 className="h-4 w-4" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {hasilCari.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-600">{daftar.length ? "Barang tidak ditemukan." : "Belum ada barang. Tambahkan barang pertama untuk memulai."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {modalTerbuka && (
        <ModalDialog onClose={tutupModal} labelledBy="barang-form-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleSubmit} className={`${card} max-h-[90vh] w-full max-w-xl overflow-y-auto`}>
            <h2 id="barang-form-title" className="mb-5 text-xl font-bold text-slate-900">{editKode ? "Ubah Barang" : "Tambah Barang"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-semibold">Kode Barang
                <input required value={form.kodeBarang} disabled={Boolean(editKode)} onChange={(event) => setForm({ ...form, kodeBarang: event.target.value })} className={`${fieldClass} disabled:cursor-not-allowed disabled:text-slate-500`} placeholder="BRG-013" />
              </label>
              <label className="space-y-2 text-sm font-semibold">Nama Barang
                <input required value={form.namaBarang} onChange={(event) => setForm({ ...form, namaBarang: event.target.value })} className={fieldClass} />
              </label>
              <label className="space-y-2 text-sm font-semibold">Kategori
                <input required list="kategori-barang" value={form.kategori} onChange={(event) => setForm({ ...form, kategori: event.target.value })} className={fieldClass} />
                <datalist id="kategori-barang">
                  {[...new Set([...kategoriStandar, ...daftar.map((item) => item.kategori).filter(Boolean)])].map((kategori) => <option key={kategori} value={kategori} />)}
                </datalist>
              </label>
              <label className="space-y-2 text-sm font-semibold">Satuan
                <input required value={form.satuan} onChange={(event) => setForm({ ...form, satuan: event.target.value })} className={fieldClass} placeholder="pcs" />
              </label>
              <label className="space-y-2 text-sm font-semibold">Stok
                <input required type="number" min="0" step="1" value={form.stok} onChange={(event) => setForm({ ...form, stok: event.target.value })} className={fieldClass} />
              </label>
              <label className="space-y-2 text-sm font-semibold sm:col-span-2">Stok Minimum
                <input required type="number" min="0" step="1" value={form.minimumStok} onChange={(event) => setForm({ ...form, minimumStok: event.target.value })} className={fieldClass} />
              </label>
            </div>
            {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" disabled={loading} onClick={tutupModal} className={buttonClass}>Batal</button>
              <button type="submit" disabled={loading} className="neu-btn-primary px-5 py-2 font-semibold disabled:opacity-60">{loading ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </form>
        </ModalDialog>
      )}

      {barangHapus && (
        <ModalDialog onClose={() => setBarangHapus(null)} labelledBy="barang-delete-title" role="alertdialog" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className={`${card} w-full max-w-sm`}>
            <h2 id="barang-delete-title" className="text-lg font-bold">Hapus barang?</h2>
            <p className="mt-2 text-sm text-slate-700">{barangHapus.namaBarang} ({barangHapus.kodeBarang}) akan dihapus.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" disabled={loading} onClick={() => setBarangHapus(null)} className={buttonClass}>Batal</button>
              <button type="button" disabled={loading} onClick={hapusBarang} className="neu-btn-primary bg-red-700 px-4 py-2 font-semibold">{loading ? "Menghapus..." : "Ya, hapus"}</button>
            </div>
          </div>
        </ModalDialog>
      )}
      {qrBarang && can(role, "produk", "qr") && <QRDialog barang={qrBarang} onClose={() => setQrBarang(null)} />}
    </div>
  );
};

export default Produk;
