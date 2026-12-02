import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
  ScanLine,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { can, getRolePrefix } from "../../auth/permissions";
import { MIN_STOK } from "../../config/stok";
import { KATEGORI_BARANG } from "../../config/kategori";
import { useData } from "../../context/DataProvider";
import { getDashboardData } from "../../services/dashboard";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const card = "neu-card p-6";
const number = new Intl.NumberFormat("id-ID");
const tanggalIndonesia = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const formatTanggal = (tanggal) => {
  const date = new Date(tanggal + "T00:00:00");
  return Number.isNaN(date.getTime()) ? tanggal : tanggalIndonesia.format(date);
};
const chartColors = { aman: "#2563eb", menipis: "#dc2626", habis: "#0f172a" };
const kategoriPergerakan = ["Semua", ...KATEGORI_BARANG];

function CategoryTabs({ options, value, onChange, label }) {
  return (
    <div className="my-4 flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-label={`Pilih kategori ${option}`}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`neu-btn px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            value === option ? "text-blue-800 shadow-[var(--inset)]" : "text-slate-700"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export const Dashboard = () => {
  const { barang, suppliers, barangMasuk, barangKeluar } = useData();
  const role = localStorage.getItem("role") || "admin";
  const prefix = getRolePrefix(role);
  const [ringkasan, setRingkasan] = useState(null);
  const [kategoriStok, setKategoriStok] = useState("Produk Mug");
  const [kategoriTransaksi, setKategoriTransaksi] = useState("Semua");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let aktif = true;

    getDashboardData({ barang, suppliers, barangMasuk, barangKeluar })
      .then((hasil) => {
        if (aktif) setRingkasan(hasil);
      })
      .catch((error) => console.error("Gagal memuat ringkasan dashboard:", error));

    return () => {
      aktif = false;
    };
  }, [barang, suppliers, barangMasuk, barangKeluar]);

  const transaksiPerBulan = useMemo(
    () => (ringkasan?.perBulan || []).map((bulan) => {
      if (kategoriTransaksi === "Semua") {
        return {
          ...bulan,
          masuk: bulan.transaksiMasuk,
          keluar: bulan.transaksiKeluar,
        };
      }
      return {
        ...bulan,
        masuk: bulan.kategori[kategoriTransaksi]?.masuk || 0,
        keluar: bulan.kategori[kategoriTransaksi]?.keluar || 0,
      };
    }),
    [ringkasan?.perBulan, kategoriTransaksi],
  );

  if (!ringkasan) {
    return (
      <p className="p-6 text-slate-600" role="status">
        Memuat ringkasan...
      </p>
    );
  }

  const stokKategori = ringkasan.stokPerBarang.filter(
    (item) => item.kategori === kategoriStok,
  );
  const satuanStok = stokKategori[0]?.satuan || "unit";
  const stokMaksimum = Math.max(0, ...stokKategori.map((item) => item.stok));
  const satuanTransaksi = ringkasan.perBulan[0]?.kategori[kategoriTransaksi]?.satuan || "";
  const renderLabelStok = ({ x, y, width, height, value, index }) => {
    if (![x, y, width, height, value].every(Number.isFinite)) return null;
    return (
      <text
        x={x + width + 6}
        y={y + height / 2}
        dy="0.35em"
        fill="#334155"
        fontSize={11}
      >
        {value} {stokKategori[index]?.satuan || satuanStok}
      </text>
    );
  };

  const statistik = [
    {
      label: "Total Barang",
      value: number.format(ringkasan.statistik.totalBarang),
      icon: Package,
    },
    {
      label: "Barang Aman",
      value: `${number.format(ringkasan.statistik.barangAman)} dari ${number.format(ringkasan.statistik.totalBarang)}`,
      icon: Package,
    },
    {
      label: "Stok Menipis",
      value: number.format(ringkasan.statistik.stokMenipis),
      icon: AlertTriangle,
    },
    {
      label: "Transaksi Bulan Ini",
      value: number.format(ringkasan.statistik.transaksiBulanIni),
      icon: Activity,
    },
  ];

  const aksi = [
    { fitur: "scan", label: "Scan QR", path: `${prefix}/scan`, icon: ScanLine },
    {
      fitur: "barangMasuk",
      label: "Barang Masuk",
      path: `${prefix}/barang-masuk`,
      icon: ArrowDownToLine,
    },
    {
      fitur: "stokKeluar",
      label: "Barang Keluar",
      path: `${prefix}/stok-keluar`,
      icon: ArrowUpFromLine,
    },
  ].filter((item) => can(role, item.fitur, "create"));

  return (
    <div className="min-h-full space-y-6 bg-[#e9edf5] p-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-600">
          Ringkasan persediaan dan transaksi
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistik.map(({ label, value, icon: Icon }) => (
          <article
            key={label}
            className={`${card} flex items-center gap-4`}
          >
            <span className="rounded-2xl bg-blue-100 p-3 text-blue-700">
              <Icon aria-hidden="true" className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm text-slate-600">{label}</p>
              <p className="text-2xl font-bold text-slate-900">{value}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className={card}>
          <h2 className="font-bold text-slate-900">Stok per Kategori</h2>
          <CategoryTabs
            options={KATEGORI_BARANG}
            value={kategoriStok}
            onChange={setKategoriStok}
            label="Pilih kategori untuk grafik stok"
          />
          <p className="sr-only">
            Stok kategori {kategoriStok} ditampilkan dalam {satuanStok}. Batang merah
            menandai stok {MIN_STOK} atau kurang.
          </p>
          {stokKategori.length ? (
            <div role="img" aria-label={`Grafik stok kategori ${kategoriStok}, satuan ${satuanStok}`}>
              <ResponsiveContainer width="100%" height={Math.max(300, stokKategori.length * 58)}>
                <BarChart
                  data={stokKategori}
                  layout="vertical"
                  margin={{ left: 12, right: 76, top: 12, bottom: 28 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    label={{ value: `Stok (${satuanStok})`, position: "insideBottom", offset: -14 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="namaBarang"
                    width={150}
                    tick={{ fill: "#334155", fontSize: 12 }}
                  />
                  <Tooltip formatter={(value) => [`${value} ${satuanStok}`, "Stok"]} />
                  <Bar
                    dataKey="stok"
                    name="Stok"
                    radius={[0, 6, 6, 0]}
                    isAnimationActive={!reduceMotion}
                    animationDuration={500}
                  >
                    {stokKategori.map((item) => (
                      <Cell
                        key={item.kodeBarang}
                        fill={item.stok <= MIN_STOK ? chartColors.menipis : chartColors.aman}
                      />
                    ))}
                    <LabelList dataKey="stok" position="right" content={renderLabelStok} />
                  </Bar>
                  {stokMaksimum <= 100 && (
                    <ReferenceLine
                      x={MIN_STOK}
                      stroke={chartColors.habis}
                      strokeDasharray="4 4"
                      label={{ value: `Min. ${MIN_STOK}`, fill: chartColors.habis, fontSize: 11 }}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-slate-600">Belum ada barang di kategori ini.</p>
          )}
        </section>

        <section className={card}>
          <h2 className="font-bold text-slate-900">Masuk vs Keluar</h2>
          <CategoryTabs
            options={kategoriPergerakan}
            value={kategoriTransaksi}
            onChange={setKategoriTransaksi}
            label="Pilih kategori untuk grafik barang masuk dan keluar"
          />
          <p className="sr-only">
            {kategoriTransaksi === "Semua"
              ? "Grafik jumlah transaksi masuk dan keluar."
              : `Grafik jumlah ${satuanTransaksi} masuk dan keluar untuk kategori ${kategoriTransaksi}.`}
          </p>
          <div
            role="img"
            aria-label={`Grafik masuk dan keluar ${kategoriTransaksi === "Semua" ? "dalam jumlah transaksi" : `dalam ${satuanTransaksi}`}`}
          >
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={transaksiPerBulan}
                margin={{ top: 16, right: 12, left: 28, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="periode" />
                <YAxis
                  allowDecimals={false}
                  label={{
                    value: kategoriTransaksi === "Semua" ? "Transaksi" : satuanTransaksi,
                    angle: -90,
                    position: "insideLeft",
                  }}
                />
                <Tooltip formatter={(value) => [
                  `${value} ${kategoriTransaksi === "Semua" ? "transaksi" : satuanTransaksi}`,
                ]} />
                <Bar
                  dataKey="masuk"
                  name="Masuk"
                  fill={chartColors.aman}
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reduceMotion}
                  animationDuration={500}
                />
                <Bar
                  dataKey="keluar"
                  name="Keluar"
                  fill="#64748b"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reduceMotion}
                  animationDuration={500}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={card}>
          <h2 className="font-bold text-slate-900">Kondisi Stok</h2>
          <p className="text-sm text-slate-600">
            Aman biru, menipis merah, habis slate gelap.
          </p>
          <div className="grid items-center gap-4 md:grid-cols-2">
            <div
              role="img"
              aria-label={`Kondisi stok: ${ringkasan.kondisiStok
                .map((item) => `${item.nama} ${item.jumlah}`)
                .join(", ")}`}
            >
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={ringkasan.kondisiStok}
                    dataKey="jumlah"
                    nameKey="nama"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={3}
                    isAnimationActive={!reduceMotion}
                    animationDuration={500}
                  >
                    <Cell fill={chartColors.aman} />
                    <Cell fill={chartColors.menipis} />
                    <Cell fill={chartColors.habis} />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-3 text-sm">
              {ringkasan.kondisiStok.map((item) => (
                <li key={item.nama} className="flex justify-between gap-4">
                  <span>{item.nama}</span>
                  <strong>{item.jumlah} barang</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={card}>
          <h2 className="font-bold text-slate-900">Perlu Restock</h2>
          {ringkasan.perluRestock.length ? (
            <ul className="mt-3 divide-y divide-slate-300">
              {ringkasan.perluRestock.map((item) => (
                <li
                  key={item.kodeBarang}
                  className="flex justify-between gap-4 py-3"
                >
                  <span className="font-medium">{item.namaBarang}</span>
                  <span className="text-red-700">
                    Tinggal {item.stok} (min. {MIN_STOK})
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Semua stok aman.</p>
          )}
        </section>

        <section className={`${card} xl:col-span-2`}>
          <h2 className="font-bold text-slate-900">Aktivitas Terbaru</h2>
          {ringkasan.aktivitasTerbaru.length ? (
            <ul className="mt-3 divide-y divide-slate-300">
              {ringkasan.aktivitasTerbaru.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span>
                    <strong>{item.jenis}</strong> · {item.namaBarang}
                    {item.namaSupplier ? ` · ${item.namaSupplier}` : ""}
                  </span>
                  <span className="text-slate-600">
                    {formatTanggal(item.tanggal)} · {item.jenis === "Masuk" ? "+" : "-"}
                    {item.jumlah}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-600">
              Belum ada aktivitas transaksi.
            </p>
          )}
        </section>
      </div>

      {aksi.length > 0 && (
        <section className={card}>
          <h2 className="font-bold text-slate-900">Aksi Cepat</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {aksi.map(({ label, path, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className="neu-btn-primary inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold"
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
