import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Printer } from "lucide-react";
import { useData } from "../../context/DataProvider";
import { getRolePrefix } from "../../auth/permissions";

export function CetakLabelQr() {
  const { barang } = useData();
  const role = localStorage.getItem("role") || "admin";
  const prefix = getRolePrefix(role);

  return (
    <div className="qr-print-page min-h-full space-y-6 bg-[#e9edf5] p-6">
      <div className="qr-print-controls flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Cetak Label QR</h1>
          <p className="text-sm text-slate-600">QR berisi kode barang.</p>
        </div>
        <div className="flex gap-3">
          <Link to={`${prefix}/produk`} className="neu-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Link>
          <button type="button" onClick={() => window.print()} className="neu-btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold">
            <Printer className="h-4 w-4" /> Cetak
          </button>
        </div>
      </div>
      {barang.length ? (
        <div className="qr-label-grid grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {barang.map((item) => (
            <article key={item.kodeBarang} className="qr-label neu-card neu-card-static flex flex-col items-center gap-2 p-5 text-center">
              <QRCodeSVG value={item.kodeBarang} size={128} level="M" includeMargin />
              <p className="font-bold text-slate-900">{item.kodeBarang}</p>
              <p className="text-sm text-slate-700">{item.namaBarang}</p>
            </article>
          ))}
        </div>
      ) : (
        <section className="neu-card neu-card-static p-8 text-center text-slate-600">Belum ada barang untuk dicetak.</section>
      )}
    </div>
  );
}
