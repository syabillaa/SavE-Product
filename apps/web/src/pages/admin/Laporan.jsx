const card =
  "rounded-3xl bg-[#e9edf5] p-6 shadow-[8px_8px_20px_#c3cad8,-8px_-8px_20px_#ffffff]";

export const Laporan = () => (
  <div className="min-h-full space-y-8 bg-[#e9edf5] p-6">
    <div>
      <h1 className="text-2xl font-extrabold text-slate-900">Laporan</h1>
      <p className="text-sm text-slate-600">Ringkasan pergerakan stok barang</p>
    </div>

    <section className={card}>
      <h2 className="text-lg font-bold text-slate-900">Riwayat Persediaan</h2>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-xs uppercase text-slate-600">
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Barang</th>
              <th className="px-4 py-3">Jenis Transaksi</th>
              <th className="px-4 py-3">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={4} className="px-4 py-10 text-center text-slate-600">
                Belum ada data laporan.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
);
