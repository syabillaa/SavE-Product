import { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff, QrCode, Save } from "lucide-react";
import { MIN_STOK } from "../../config/stok";
import { useData } from "../../context/DataProvider";
import { Toast } from "../../components/Toast";

const READER_ID = "save-product-qr-reader";
const hariIni = () => new Date().toLocaleDateString("en-CA");
const inputClass = "neu-inset w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-700";

export function ScanQr() {
  const { barang, suppliers, profiles, catatBarangMasuk, catatBarangKeluar } = useData();
  const scannerRef = useRef(null);
  const startedRef = useRef(false);
  const recentScans = useRef(new Map());
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraMessage, setCameraMessage] = useState("");
  const [scanMessage, setScanMessage] = useState("");
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({ jenis: "masuk", tanggal: hariIni(), jumlah: "1", kodeSupplier: "", keterangan: "" });
  const [manualCode, setManualCode] = useState("");
  const role = localStorage.getItem("role") || "admin";
  const userId = profiles.find((profile) => profile.role === role)?.id;

  const lookup = useCallback((rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    const now = Date.now();
    const lastScan = recentScans.current.get(code) || 0;
    if (now - lastScan < 1500) return;
    recentScans.current.set(code, now);
    const found = barang.find((item) => item.kodeBarang.toUpperCase() === code);
    setError("");
    if (!found) {
      setSelected(null);
      setScanMessage(`Barang tidak ditemukan: ${code}`);
      return;
    }
    setSelected(found);
    setScanMessage("");
    setForm((current) => ({ ...current, tanggal: hariIni(), jumlah: "1", kodeSupplier: "", keterangan: "" }));
  }, [barang]);

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    scannerRef.current = null;
    if (startedRef.current) {
      startedRef.current = false;
      try { await scanner.stop(); } catch { /* Kamera mungkin sudah dihentikan browser. */ }
    }
    try { await scanner.clear(); } catch { /* Elemen kamera sudah dilepas. */ }
    setCameraOn(false);
  }, []);

  useEffect(() => () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    scannerRef.current = null;
    if (startedRef.current) {
      startedRef.current = false;
      scanner.stop().catch(() => {}).finally(() => scanner.clear().catch(() => {}));
    } else {
      scanner.clear().catch(() => {});
    }
  }, []);

  const startCamera = async () => {
    if (scannerRef.current || cameraOn) return;
    setCameraMessage("Meminta izin kamera…");
    setScanMessage("");
    try {
      const scanner = new Html5Qrcode(READER_ID);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 },
        (decodedText) => lookup(decodedText),
        () => {},
      );
      startedRef.current = true;
      setCameraOn(true);
      setCameraMessage("");
    } catch (cause) {
      const detail = String(cause?.message || cause || "");
      const denied = /permission|denied|not allowed/i.test(detail);
      const unavailable = /not found|no camera|device/i.test(detail);
      setCameraMessage(denied
        ? "Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau ketik kode barang di bawah."
        : unavailable
          ? "Kamera tidak ditemukan. Kamu tetap bisa memakai kode manual atau scanner USB."
          : "Kamera tidak dapat dibuka. Coba lagi atau masukkan kode secara manual.");
      await stopCamera();
    }
  };

  const saveTransaction = async (event) => {
    event.preventDefault();
    if (!selected || saving) return;
    setError("");
    setSaving(true);
    try {
      const input = { ...form, kodeBarang: selected.kodeBarang, userId };
      const operation = form.jenis === "masuk" ? catatBarangMasuk : catatBarangKeluar;
      const result = await operation(input);
      if (form.jenis === "keluar" && result.barang.stok <= MIN_STOK) {
        setToast(`Stok ${result.barang.namaBarang} tinggal ${result.barang.stok} ${result.barang.satuan}`);
      } else {
        setToast(`Barang ${form.jenis} berhasil dicatat.`);
      }
      setSelected(null);
      setScanMessage("Siap memindai barang berikutnya.");
      setForm((current) => ({ ...current, jumlah: "1", kodeSupplier: "", keterangan: "" }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Transaksi gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  const card = "neu-card neu-card-static p-5 md:p-6";
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-extrabold text-slate-900">Scan QR</h1><p className="mt-1 text-sm text-slate-600">Pindai label barang, lalu catat barang masuk atau keluar.</p></div>
      <section className={`${card} grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.8fr)]`}>
        <div>
          <div id={READER_ID} className="neu-inset mx-auto min-h-64 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-300" aria-label="Area kamera untuk memindai QR" />
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={startCamera} disabled={cameraOn} className="neu-btn-primary inline-flex items-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-50"><Camera className="h-4 w-4" />Mulai kamera</button>
            <button type="button" onClick={stopCamera} disabled={!cameraOn} className="neu-btn inline-flex items-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-50"><CameraOff className="h-4 w-4" />Berhenti</button>
          </div>
          {cameraMessage && <p role="status" className="mt-3 text-sm text-slate-700">{cameraMessage}</p>}
          <p className="mt-3 text-xs leading-relaxed text-slate-600">Kamera hanya bisa digunakan di localhost atau HTTPS. Akses dari ponsel melalui alamat IP lokal (HTTP) biasanya diblokir browser.</p>
          <form className="mt-5 flex flex-col gap-2 sm:flex-row" onSubmit={(event) => { event.preventDefault(); lookup(manualCode); setManualCode(""); }}>
            <label className="sr-only" htmlFor="manual-barcode">Ketik kode barang atau gunakan scanner USB</label>
            <input id="manual-barcode" value={manualCode} onChange={(event) => setManualCode(event.target.value)} placeholder="Ketik kode barang, misalnya BRG-001" className={inputClass} />
            <button type="submit" className="neu-btn px-5 py-3 text-sm font-bold"><QrCode className="mr-2 inline h-4 w-4" />Cari</button>
          </form>
          <p className="mt-2 text-xs text-slate-600">Scanner USB yang mengetik seperti keyboard bisa langsung menekan Enter.</p>
        </div>

        <div className="min-w-0">
          {selected ? <article className="neu-inset rounded-2xl border border-slate-300 p-4" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Barang ditemukan</p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900">{selected.namaBarang}</h2>
            <p className="text-sm text-slate-600">{selected.kodeBarang} · {selected.kategori}</p>
            <p className={`mt-3 text-sm font-bold ${selected.stok <= MIN_STOK ? "text-red-700" : "text-slate-800"}`}>Stok sekarang: {selected.stok} {selected.satuan}{selected.stok <= MIN_STOK ? ` · stok menipis (min. ${MIN_STOK})` : ""}</p>
            <form onSubmit={saveTransaction} noValidate className="mt-5 space-y-4">
              <fieldset><legend className="mb-2 text-sm font-semibold text-slate-800">Jenis transaksi</legend><div className="flex gap-2"><button type="button" onClick={() => setForm((current) => ({ ...current, jenis: "masuk", kodeSupplier: "" }))} aria-pressed={form.jenis === "masuk"} className={`neu-btn flex-1 p-3 text-sm font-bold ${form.jenis === "masuk" ? "ring-2 ring-blue-600 text-blue-800" : ""}`}>Masuk</button><button type="button" onClick={() => setForm((current) => ({ ...current, jenis: "keluar", kodeSupplier: "" }))} aria-pressed={form.jenis === "keluar"} className={`neu-btn flex-1 p-3 text-sm font-bold ${form.jenis === "keluar" ? "ring-2 ring-blue-600 text-blue-800" : ""}`}>Keluar</button></div></fieldset>
              <label className="block space-y-2 text-sm font-semibold text-slate-800"><span>Tanggal</span><input type="date" required value={form.tanggal} onChange={(event) => setForm((current) => ({ ...current, tanggal: event.target.value }))} className={inputClass} /></label>
              {form.jenis === "masuk" && <label className="block space-y-2 text-sm font-semibold text-slate-800"><span>Supplier (wajib)</span><select required value={form.kodeSupplier} onChange={(event) => setForm((current) => ({ ...current, kodeSupplier: event.target.value }))} className={inputClass}><option value="">Pilih supplier</option>{suppliers.map((supplier) => <option key={supplier.kodeSupplier} value={supplier.kodeSupplier}>{supplier.namaSupplier}</option>)}</select></label>}
              <label className="block space-y-2 text-sm font-semibold text-slate-800"><span>Jumlah</span><input type="number" min="1" step="1" required value={form.jumlah} onChange={(event) => setForm((current) => ({ ...current, jumlah: event.target.value }))} className={inputClass} /></label>
              <label className="block space-y-2 text-sm font-semibold text-slate-800"><span>Keterangan</span><input value={form.keterangan} onChange={(event) => setForm((current) => ({ ...current, keterangan: event.target.value }))} className={inputClass} /></label>
              {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
              <button type="submit" disabled={saving} className="neu-btn-primary flex w-full items-center justify-center gap-2 p-3 text-sm font-bold disabled:opacity-60"><Save className="h-4 w-4" />{saving ? "Menyimpan…" : "Simpan"}</button>
            </form>
          </article> : <div className="neu-inset flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-300 p-6 text-center"><QrCode className="h-10 w-10 text-slate-500" /><p className="mt-3 font-bold text-slate-800">Belum ada barang dipindai</p><p className="mt-1 text-sm text-slate-600">Arahkan kamera ke QR atau ketik kode barang.</p>{scanMessage && <p role="status" className="mt-3 text-sm font-semibold text-red-700">{scanMessage}</p>}</div>}
        </div>
      </section>
      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
