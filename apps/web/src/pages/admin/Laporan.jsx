import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { KATEGORI_BARANG } from "../../config/kategori";
import { MIN_STOK } from "../../config/stok";
import { useData } from "../../context/DataProvider";
import { getReportData } from "../../services/laporan";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const card = "neu-card min-w-0 p-4 sm:p-5 md:p-6";
const staticCard = "neu-card neu-card-static min-w-0 p-4 sm:p-5 md:p-6";
const field = "neu-inset min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600";
const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const tanggalIndonesia = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const formatTanggal = (tanggal) => {
  const date = new Date(tanggal + "T00:00:00");
  return Number.isNaN(date.getTime()) ? tanggal : tanggalIndonesia.format(date);
};
const monthLabel = (month) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
    new Date(month + "-01T00:00:00"),
  );
const lineColors = [
  "#1d4ed8", "#b91c1c", "#047857", "#7e22ce", "#c2410c", "#0e7490",
  "#a21caf", "#4d7c0f", "#be123c", "#4338ca", "#0f766e", "#9a3412",
];
const csvCell = (value) => '"' + String(value ?? "").replaceAll('"', '""') + '"';

export function Laporan() {
  const { barang, barangMasuk, barangKeluar } = useData();
  const [period, setPeriod] = useState("3-bulan");
  const [selectedCategory, setSelectedCategory] = useState("Produk Mug");
  const [selectedCodes, setSelectedCodes] = useState([]);
  const barangFilter = useMemo(
    () =>
      selectedCategory === "Semua"
        ? barang
        : barang.filter((item) => item.kategori === selectedCategory),
    [barang, selectedCategory],
  );
  const report = useMemo(
    () =>
      getReportData(
        { barang, barangMasuk, barangKeluar },
        period,
        selectedCodes,
        selectedCategory,
      ),
    [barang, barangMasuk, barangKeluar, period, selectedCodes, selectedCategory],
  );
  const reduceMotion = useReducedMotion();
  const barangByCode = new Map(barang.map((item) => [item.kodeBarang, item]));
  const groupedSummary = report.summary.reduce((groups, item) => {
    (groups[item.kategori] ||= []).push(item);
    return groups;
  }, {});
  const satuan = report.barang[0]?.satuan || "";
  const unitBatang = selectedCategory === "Semua" ? "transaksi" : satuan;

  const exportCsv = () => {
    const rows = [
      [
        "Bagian", "Periode", "Kode Barang", "Nama Barang", "Kategori", "Satuan",
        "Stok Awal", "Masuk", "Keluar", "Stok Akhir", "Status", "Tanggal",
        "Jenis", "Jumlah", "Keterangan",
      ],
      ...report.summary.map((item) => [
        "Ringkasan",
        period === "3-bulan" ? "3 bulan terakhir" : monthLabel(period),
        item.kodeBarang,
        item.namaBarang,
        item.kategori,
        item.satuan,
        item.stokAwal,
        item.masuk,
        item.keluar,
        item.stokAkhir,
        item.status,
        "",
        "",
        "",
        "",
      ]),
      ...report.history.map((item) => {
        const barangItem = barangByCode.get(item.kodeBarang);
        return [
          "Transaksi",
          "",
          item.kodeBarang,
          barangItem?.namaBarang || item.kodeBarang,
          barangItem?.kategori || "",
          barangItem?.satuan || "",
          "",
          "",
          "",
          "",
          "",
          item.tanggal,
          item.jenis,
          item.jumlah,
          item.keterangan,
        ];
      }),
    ];
    const csv = String.fromCharCode(0xfeff) + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "laporan-stok-" + period + ".csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="report-print-area min-h-full space-y-5 p-1 sm:p-2 md:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Laporan</h1>
          <p className="mt-1 text-sm text-slate-700">
            Ringkasan stok dan pergerakan barang.
          </p>
        </div>
        <div className="report-print-controls flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="neu-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="neu-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold"
          >
            <Printer aria-hidden="true" className="h-4 w-4" />
            Cetak
          </button>
        </div>
      </header>

      <section
        className={staticCard + " report-print-controls grid gap-4 md:grid-cols-3"}
        aria-label="Filter laporan"
      >
        <label className="space-y-2 text-sm font-semibold text-slate-800">
          <span>Periode</span>
          <select value={period} onChange={(event) => setPeriod(event.target.value)} className={field}>
            <option value="3-bulan">3 bulan terakhir</option>
            {report.availableMonths.map((month) => (
              <option key={month} value={month}>{monthLabel(month)}</option>
            ))}
          </select>
        </label>
        <label className="space-y-2 text-sm font-semibold text-slate-800">
          <span>Kategori</span>
          <select
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value);
              setSelectedCodes([]);
            }}
            className={field}
          >
            <option value="Semua">Semua kategori</option>
            {KATEGORI_BARANG.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </label>
        <label className="space-y-2 text-sm font-semibold text-slate-800">
          <span>Barang (kosong berarti semua dalam kategori)</span>
          <select
            multiple
            value={selectedCodes}
            onChange={(event) =>
              setSelectedCodes(
                Array.from(event.target.selectedOptions, (option) => option.value),
              )
            }
            className={field + " min-h-28"}
            aria-label="Pilih satu atau beberapa barang untuk laporan"
          >
            {barangFilter.map((item) => (
              <option key={item.kodeBarang} value={item.kodeBarang}>
                {item.kodeBarang} � {item.namaBarang}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs font-normal text-slate-700 md:col-span-3">
          Grafik garis hanya menampilkan satu kategori agar satuannya tetap sama.
          Batas stok menipis: {MIN_STOK}.
        </p>
      </section>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <section className={card}>
          <h2 className="font-bold text-slate-900">Stok Akhir per Bulan</h2>
          {selectedCategory === "Semua" ? (
            <p className="py-16 text-center text-slate-700">
              Pilih satu kategori untuk melihat garis stok dalam satuan yang sama.
            </p>
          ) : report.barang.length && report.lineData.length ? (
            <>
              <p className="sr-only">
                Grafik stok akhir bulanan kategori {selectedCategory}, satuan {satuan}.
                {report.barang.map((item) =>
                  " " + item.namaBarang + " " +
                  report.lineData.map((row) => row[item.kodeBarang] + " " + satuan).join(", "),
                ).join("; ")}
              </p>
              <div
                role="img"
                aria-label={"Grafik garis stok akhir per bulan, satuan " + satuan}
                className="mt-3 h-72 min-w-0 sm:h-80"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.lineData} margin={{ top: 10, right: 12, left: 8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="periode" tick={{ fill: "#334155", fontSize: 11 }} />
                    <YAxis
                      allowDecimals={false}
                      width={58}
                      label={{
                        value: "Stok akhir (" + satuan + ")",
                        angle: -90,
                        position: "insideLeft",
                      }}
                      tick={{ fill: "#334155", fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        number.format(value) + " " + satuan,
                        name,
                      ]}
                    />
                    <Legend />
                    {report.barang.map((item, index) => (
                      <Line
                        key={item.kodeBarang}
                        type="monotone"
                        dataKey={item.kodeBarang}
                        name={item.namaBarang}
                        stroke={lineColors[index % lineColors.length]}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        isAnimationActive={!reduceMotion}
                        animationDuration={500}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <p className="py-16 text-center text-slate-700">
              Pilih barang untuk melihat grafik.
            </p>
          )}
        </section>

        <section className={card}>
          <h2 className="font-bold text-slate-900">Barang Masuk vs Keluar</h2>
          <p className="sr-only">
            Grafik jumlah masuk dan keluar per bulan dalam {unitBatang}.
          </p>
          <div
            role="img"
            aria-label={"Grafik batang masuk dan keluar per bulan dalam " + unitBatang}
            className="mt-3 h-72 min-w-0 sm:h-80"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.monthlyRows} margin={{ top: 10, right: 12, left: 18, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="periode" tick={{ fill: "#334155", fontSize: 11 }} />
                <YAxis
                  allowDecimals={false}
                  width={55}
                  label={{ value: unitBatang, angle: -90, position: "insideLeft" }}
                  tick={{ fill: "#334155", fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value, name) => [
                    number.format(value) + " " + unitBatang,
                    name,
                  ]}
                />
                <Legend />
                <Bar
                  dataKey="masuk"
                  name="Masuk"
                  fill="#1d4ed8"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={!reduceMotion}
                  animationDuration={500}
                />
                <Bar
                  dataKey="keluar"
                  name="Keluar"
                  fill="#475569"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={!reduceMotion}
                  animationDuration={500}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className={staticCard}>
        <h2 className="mb-4 font-bold text-slate-900">Ringkasan per Barang</h2>
        <div className="overflow-x-auto rounded-xl">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-300 text-slate-700">
              <tr>
                {["Kode", "Nama Barang", "Stok Awal", "Masuk", "Keluar", "Stok Akhir", "Status"].map((label) => (
                  <th key={label} className="px-3 py-3">{label}</th>
                ))}
              </tr>
            </thead>
            {Object.entries(groupedSummary).map(([category, items]) => (
              <tbody key={category} className="divide-y divide-slate-300">
                <tr className="bg-slate-100">
                  <th colSpan={7} className="px-3 py-2 text-left font-bold text-slate-800">
                    {category}
                  </th>
                </tr>
                {items.map((item) => (
                  <tr key={item.kodeBarang}>
                    <td className="px-3 py-3 font-semibold">{item.kodeBarang}</td>
                    <td className="px-3 py-3">{item.namaBarang}</td>
                    <td className="px-3 py-3">{number.format(item.stokAwal)} {item.satuan}</td>
                    <td className="px-3 py-3">{number.format(item.masuk)} {item.satuan}</td>
                    <td className="px-3 py-3">{number.format(item.keluar)} {item.satuan}</td>
                    <td className="px-3 py-3 font-bold">{number.format(item.stokAkhir)} {item.satuan}</td>
                    <td className="px-3 py-3">
                      <span className={"rounded-full px-2.5 py-1 text-xs font-bold " + (
                        item.status === "Aman"
                          ? "bg-blue-100 text-blue-800"
                          : item.status === "Habis"
                            ? "bg-slate-900 text-white"
                            : "bg-red-100 text-red-800"
                      )}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
            {!report.summary.length && (
              <tbody>
                <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-700">Belum ada barang untuk ditampilkan.</td></tr>
              </tbody>
            )}
          </table>
        </div>
      </section>

      <section className={staticCard}>
        <h2 className="mb-4 font-bold text-slate-900">Riwayat Transaksi</h2>
        <div className="overflow-x-auto rounded-xl">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-300 text-slate-700">
              <tr>
                {["Tanggal", "Jenis", "Kode", "Barang", "Jumlah", "Keterangan"].map((label) => (
                  <th key={label} className="px-3 py-3">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {report.history.map((item) => {
                const barangItem = barangByCode.get(item.kodeBarang);
                return (
                  <tr key={item.jenis + "-" + item.id}>
                    <td className="px-3 py-3">{formatTanggal(item.tanggal)}</td>
                    <td className="px-3 py-3 font-semibold">{item.jenis}</td>
                    <td className="px-3 py-3">{item.kodeBarang}</td>
                    <td className="px-3 py-3">{barangItem?.namaBarang || item.kodeBarang}</td>
                    <td className="px-3 py-3">{number.format(item.jumlah)} {barangItem?.satuan}</td>
                    <td className="px-3 py-3">{item.keterangan || "-"}</td>
                  </tr>
                );
              })}
              {!report.history.length && (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-700">Belum ada transaksi pada periode ini.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
