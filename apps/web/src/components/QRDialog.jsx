import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Printer, X } from "lucide-react";
import { ModalDialog } from "./ModalDialog";

export function QRDialog({ barang, onClose }) {
  const canvasRef = useRef(null);

  const downloadPng = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.href = canvasRef.current.toDataURL("image/png");
    link.download = `${barang.kodeBarang}.png`;
    link.click();
  };

  return (
    <ModalDialog onClose={onClose} labelledBy="qr-dialog-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <section className="qr-print-area neu-card neu-card-static w-full max-w-sm p-6 text-center">
        <div className="qr-print-controls mb-4 flex items-center justify-between">
          <h2 id="qr-dialog-title" className="text-lg font-bold text-slate-900">
            Label QR Barang
          </h2>
          <button
            type="button"
            aria-label="Tutup QR"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col items-center gap-2">
          <QRCodeCanvas
            ref={canvasRef}
            value={barang.kodeBarang}
            size={220}
            level="M"
            includeMargin
          />
          <p className="font-bold text-slate-900">{barang.kodeBarang}</p>
          <p className="text-sm text-slate-700">{barang.namaBarang}</p>
        </div>
        <div className="qr-print-controls mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={downloadPng}
            className="neu-btn-primary px-4 py-2 text-sm font-semibold"
          >
            Unduh PNG
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="neu-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"
          >
            <Printer className="h-4 w-4" /> Cetak
          </button>
        </div>
      </section>
    </ModalDialog>
  );
}
