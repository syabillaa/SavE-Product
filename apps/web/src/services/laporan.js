import { MIN_STOK } from "../config/stok";

const monthOf = (date) => String(date).slice(0, 7);
const parseMonth = (month) => new Date(`${month}-01T00:00:00`);
const formatMonth = (month) => new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
}).format(parseMonth(month));

export function getReportData(
  data,
  period = "3-bulan",
  selectedCodes = [],
  selectedCategory = "Produk Mug",
  today = new Date(),
) {
  const { barang, barangMasuk, barangKeluar } = data;
  const currentMonth = monthOf(today.toLocaleDateString("sv-SE"));
  const allTransactions = [
    ...barangMasuk.map((item) => ({ ...item, jenis: "Masuk" })),
    ...barangKeluar.map((item) => ({ ...item, jenis: "Keluar" })),
  ];
  const monthSet = new Set(allTransactions.map((item) => monthOf(item.tanggal)));
  if (!monthSet.size) monthSet.add(currentMonth);
  const availableMonths = [...monthSet].filter((item) => item <= currentMonth).sort();
  const months = period === "3-bulan"
    ? availableMonths.slice(-3)
    : availableMonths.includes(period) ? [period] : [currentMonth];
  const firstMonth = months[0];
  const categoryBarang = selectedCategory === "Semua"
    ? barang
    : barang.filter((item) => item.kategori === selectedCategory);
  const categoryCodes = new Set(categoryBarang.map((item) => item.kodeBarang));
  const chosenBarang = categoryBarang.filter(
    (item) => !selectedCodes.length || selectedCodes.includes(item.kodeBarang),
  );
  const inByCode = new Map();
  const outByCode = new Map();
  for (const item of barangMasuk) inByCode.set(item.kodeBarang, (inByCode.get(item.kodeBarang) || 0) + Number(item.jumlah));
  for (const item of barangKeluar) outByCode.set(item.kodeBarang, (outByCode.get(item.kodeBarang) || 0) + Number(item.jumlah));

  const monthlyRows = months.map((month) => ({
    month,
    periode: formatMonth(month),
    masuk: 0,
    keluar: 0,
    satuan: selectedCategory === "Semua"
      ? "transaksi"
      : categoryBarang[0]?.satuan || "",
  }));
  for (const item of allTransactions) {
    if (selectedCategory !== "Semua" && !categoryCodes.has(item.kodeBarang)) continue;
    if (selectedCodes.length && !selectedCodes.includes(item.kodeBarang)) continue;
    const row = monthlyRows.find((value) => value.month === monthOf(item.tanggal));
    if (row) {
      const field = item.jenis === "Masuk" ? "masuk" : "keluar";
      row[field] += selectedCategory === "Semua" ? 1 : Number(item.jumlah);
    }
  }

  const summary = chosenBarang.map((item) => {
    const baseline = Number(item.stok || 0) - (inByCode.get(item.kodeBarang) || 0) + (outByCode.get(item.kodeBarang) || 0);
    const beforeRange = allTransactions
      .filter((transaction) => transaction.kodeBarang === item.kodeBarang && monthOf(transaction.tanggal) < firstMonth)
      .reduce((total, transaction) => total + (transaction.jenis === "Masuk" ? Number(transaction.jumlah) : -Number(transaction.jumlah)), 0);
    const rangeTransactions = allTransactions.filter((transaction) => transaction.kodeBarang === item.kodeBarang && months.includes(monthOf(transaction.tanggal)));
    const masuk = rangeTransactions.filter((transaction) => transaction.jenis === "Masuk").reduce((total, transaction) => total + Number(transaction.jumlah), 0);
    const keluar = rangeTransactions.filter((transaction) => transaction.jenis === "Keluar").reduce((total, transaction) => total + Number(transaction.jumlah), 0);
    const stokAwal = baseline + beforeRange;
    const stokAkhir = stokAwal + masuk - keluar;
    return { ...item, stokAwal, masuk, keluar, stokAkhir, status: stokAkhir <= 0 ? "Habis" : stokAkhir <= MIN_STOK ? "Menipis" : "Aman" };
  });

  const lineData = selectedCategory === "Semua" ? [] : monthlyRows.map((monthRow) => {
    const row = { periode: monthRow.periode };
    for (const item of chosenBarang) {
      const baseline = Number(item.stok || 0) - (inByCode.get(item.kodeBarang) || 0) + (outByCode.get(item.kodeBarang) || 0);
      const movement = allTransactions
        .filter((transaction) => transaction.kodeBarang === item.kodeBarang && monthOf(transaction.tanggal) <= monthRow.month)
        .reduce((total, transaction) => total + (transaction.jenis === "Masuk" ? Number(transaction.jumlah) : -Number(transaction.jumlah)), 0);
      row[item.kodeBarang] = baseline + movement;
    }
    return row;
  });
  const history = allTransactions
    .filter((item) =>
      months.includes(monthOf(item.tanggal)) &&
      (selectedCategory === "Semua" || categoryCodes.has(item.kodeBarang)) &&
      (!selectedCodes.length || selectedCodes.includes(item.kodeBarang))
    )
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id.localeCompare(a.id));

  return {
    months,
    availableMonths: availableMonths.slice().reverse(),
    summary,
    monthlyRows,
    lineData,
    history,
    barang: chosenBarang,
    kategori: selectedCategory,
  };
}

