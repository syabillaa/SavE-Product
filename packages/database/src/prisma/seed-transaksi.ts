import { pathToFileURL } from "node:url";

import { db } from "./db.ts";

type BarangConfig = {
  kodeBarang: string;
  namaBarang: string;
  stokAwal: number;
  packSize: number;
  pembelian: string;
};

type RawMasuk = {
  tanggal: string;
  kodeBarang: string;
  jumlah: number;
  keterangan: string;
};

type RawKeluar = {
  tanggal: string;
  kodeBarang: string;
  jumlah: number;
  keterangan: string;
};

const barangConfig: BarangConfig[] = [
  { kodeBarang: "BRG-001", namaBarang: "Mug", stokAwal: 72, packSize: 36, pembelian: "kardus" },
  { kodeBarang: "BRG-002", namaBarang: "Dus Mug", stokAwal: 100, packSize: 50, pembelian: "kardus" },
  { kodeBarang: "BRG-003", namaBarang: "Kertas Sublim", stokAwal: 300, packSize: 100, pembelian: "pack" },
  { kodeBarang: "BRG-004", namaBarang: "Kertas Foto 230 gsm", stokAwal: 150, packSize: 50, pembelian: "pack" },
  { kodeBarang: "BRG-005", namaBarang: "Kertas Foto 260 gsm", stokAwal: 100, packSize: 50, pembelian: "pack" },
  { kodeBarang: "BRG-006", namaBarang: "Kertas A4 80 gsm", stokAwal: 1000, packSize: 500, pembelian: "rim" },
  { kodeBarang: "BRG-007", namaBarang: "Kertas F4 80 gsm", stokAwal: 1000, packSize: 500, pembelian: "rim" },
  { kodeBarang: "BRG-008", namaBarang: "Tinta Sublim CMYK", stokAwal: 400, packSize: 100, pembelian: "botol" },
  { kodeBarang: "BRG-009", namaBarang: "Tinta Bulk CMYK", stokAwal: 500, packSize: 100, pembelian: "botol" },
  { kodeBarang: "BRG-010", namaBarang: "Lakban Bening 200y", stokAwal: 6, packSize: 1, pembelian: "roll" },
  { kodeBarang: "BRG-011", namaBarang: "Lakban Fragile 300y", stokAwal: 4, packSize: 1, pembelian: "roll" },
  { kodeBarang: "BRG-012", namaBarang: "Bubble Wrap", stokAwal: 100, packSize: 50, pembelian: "roll" },
];

function buildTransaksi() {
  const random = (() => {
    let seed = 0x5eed2026;
    return () => {
      seed += 0x6d2b79f5;
      let value = seed;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  })();

  const randomInt = (minimum: number, maximum: number) =>
    minimum + Math.floor(random() * (maximum - minimum + 1));
  const choose = <T>(options: T[]) => options[Math.floor(random() * options.length)] as T;
  const dateKeys: string[] = [];
  for (
    let timestamp = Date.UTC(2026, 8, 1);
    timestamp <= Date.UTC(2026, 11, 2);
    timestamp += 86400000
  ) {
    dateKeys.push(new Date(timestamp).toISOString().slice(0, 10));
  }

  const dailyPlans: Array<{
    tanggal: string;
    mugN: number;
    ranges: [number, number];
    candidates: RawKeluar[];
    quiet?: boolean;
  }> = [];
  let nextTapeBening = randomInt(2, 5);
  let nextTapeFragile = randomInt(8, 13);

  for (let dayIndex = 0; dayIndex < dateKeys.length; dayIndex += 1) {
    const tanggal = dateKeys[dayIndex]!;
    const date = new Date(tanggal + "T00:00:00Z");
    const month = date.getUTCMonth();
    const sunday = date.getUTCDay() === 0;
    const ranges: [number, number] = month === 8 ? [8, 15] : month === 9 ? [14, 25] : [20, 40];
    const quietSunday = date.getUTCDay() === 0 && date.getUTCDate() <= 7;
    if (quietSunday) {
      dailyPlans.push({ tanggal, mugN: 0, ranges, candidates: [], quiet: true });
      continue;
    }
    const mugChance = sunday ? 0.55 : 0.86;
    const photoChance = sunday ? 0.35 : 0.66;
    const documentChance = sunday ? 0.5 : 0.78;
    const packageChance = sunday ? 0.25 : 0.55;
    const mugN = random() < mugChance ? randomInt(ranges[0], ranges[1]) : 0;
    const candidates: RawKeluar[] = [];

    if (random() < photoChance) {
      let photo230 = random() < 0.75;
      let photo260 = random() < 0.58;
      if (!photo230 && !photo260) {
        if (random() < 0.5) photo230 = true;
        else photo260 = true;
      }
      const note = choose(["Print polaroid/foto", "Pemakaian print foto/dokumen"]);
      if (photo230) {
        candidates.push({ kodeBarang: "BRG-004", tanggal, jumlah: randomInt(2, 10), keterangan: note });
      }
      if (photo260) {
        candidates.push({ kodeBarang: "BRG-005", tanggal, jumlah: randomInt(1, 6), keterangan: note });
      }
      candidates.push({ kodeBarang: "BRG-009", tanggal, jumlah: randomInt(3, 8), keterangan: note });
    }

    if (random() < documentChance) {
      const note = "Print dokumen";
      if (random() < 0.9) {
        candidates.push({ kodeBarang: "BRG-006", tanggal, jumlah: randomInt(5, 20), keterangan: note });
      }
      if (random() < 0.75) {
        candidates.push({ kodeBarang: "BRG-007", tanggal, jumlah: randomInt(2, 8), keterangan: note });
      }
      if (!candidates.some((item) => item.kodeBarang === "BRG-006" || item.kodeBarang === "BRG-007")) {
        candidates.push({
          kodeBarang: random() < 0.5 ? "BRG-006" : "BRG-007",
          tanggal,
          jumlah: randomInt(2, 8),
          keterangan: note,
        });
      }
    }

    if (random() < packageChance) {
      candidates.push({ kodeBarang: "BRG-012", tanggal, jumlah: randomInt(2, 6), keterangan: "Packaging pengiriman" });
    }

    if (dayIndex >= nextTapeBening) {
      candidates.push({ kodeBarang: "BRG-010", tanggal, jumlah: 1, keterangan: "Packaging" });
      nextTapeBening = dayIndex + randomInt(6, 10);
    }
    if (dayIndex >= nextTapeFragile) {
      candidates.push({ kodeBarang: "BRG-011", tanggal, jumlah: 1, keterangan: "Packaging" });
      nextTapeFragile = dayIndex + randomInt(12, 18);
    }

    dailyPlans.push({ tanggal, mugN, ranges, candidates });
  }

  const mugDays = dailyPlans.filter((day) => day.mugN > 0);
  let totalMugOrders = mugDays.reduce((total, day) => total + day.mugN, 0);
  let residueAdjustment = (31 - (totalMugOrders % 36) + 36) % 36;
  for (let index = mugDays.length - 1; index >= 0 && residueAdjustment > 0; index -= 1) {
    const day = mugDays[index]!;
    const available = day.ranges[1] - day.mugN;
    const increase = Math.min(available, residueAdjustment);
    day.mugN += increase;
    residueAdjustment -= increase;
  }
  if (residueAdjustment > 0) {
    throw new Error("Generator stok gagal menyesuaikan pembelian Mug.");
  }

  const rawKeluar: RawKeluar[] = [];
  for (const day of dailyPlans) {
    const events: RawKeluar[] = [];
    if (day.mugN > 0) {
      const n = day.mugN;
      events.push(
        { kodeBarang: "BRG-001", tanggal: day.tanggal, jumlah: n, keterangan: choose([`Produksi ${n} mug custom`, `Cetak desain ${n} mug`, "Pemakaian cetak mug"]) },
        { kodeBarang: "BRG-002", tanggal: day.tanggal, jumlah: n, keterangan: `Packaging ${n} mug` },
        { kodeBarang: "BRG-003", tanggal: day.tanggal, jumlah: n, keterangan: choose([`Cetak desain ${n} mug`, "Pemakaian cetak mug"]) },
        { kodeBarang: "BRG-008", tanggal: day.tanggal, jumlah: Math.round(n * (1.6 + random() * 0.7)), keterangan: "Pemakaian cetak mug" },
      );
    }
    const seen = new Set(events.map((item) => item.kodeBarang));
    for (const candidate of day.candidates) {
      if (seen.has(candidate.kodeBarang) || seen.size >= 9) continue;
      events.push(candidate);
      seen.add(candidate.kodeBarang);
    }
    rawKeluar.push(...events);
  }

  const outgoingByCode = new Map(barangConfig.map((item) => [item.kodeBarang, 0]));
  const outgoingByDateAndCode = new Map<string, number>();
  for (const item of rawKeluar) {
    outgoingByCode.set(item.kodeBarang, (outgoingByCode.get(item.kodeBarang) ?? 0) + item.jumlah);
    const key = item.tanggal + "|" + item.kodeBarang;
    outgoingByDateAndCode.set(key, (outgoingByDateAndCode.get(key) ?? 0) + item.jumlah);
  }

  const endingStocks = new Map<string, number>();
  const inboundPacks = new Map<string, number>();
  for (const item of barangConfig) {
    const keluar = outgoingByCode.get(item.kodeBarang) ?? 0;
    let target = 0;
    let packs = 0;
    if (item.kodeBarang === "BRG-001") {
      target = 5;
      packs = (keluar + target - item.stokAwal) / item.packSize;
      if (!Number.isInteger(packs) || packs < 0) {
        throw new Error("Jumlah pembelian Mug tidak cocok dengan isi kardus.");
      }
    } else if (item.kodeBarang === "BRG-010") {
      target = 4;
      packs = keluar + target - item.stokAwal;
    } else if (item.kodeBarang === "BRG-011") {
      target = 3;
      packs = keluar + target - item.stokAwal;
    } else {
      packs = Math.max(0, Math.ceil((keluar + 6 - item.stokAwal) / item.packSize));
      target = item.stokAwal + packs * item.packSize - keluar;
    }
    const stokBolehMenipis = ["BRG-001", "BRG-010", "BRG-011"].includes(item.kodeBarang);
    if (
      !Number.isInteger(packs) ||
      packs < 0 ||
      (stokBolehMenipis
        ? target !== (item.kodeBarang === "BRG-001" ? 5 : item.kodeBarang === "BRG-010" ? 4 : 3)
        : target <= 5) ||
      target > item.stokAwal * 2
    ) {
      throw new Error("Saldo akhir " + item.kodeBarang + " di luar batas.");
    }
    endingStocks.set(item.kodeBarang, target);
    inboundPacks.set(item.kodeBarang, packs);
  }

  const dayCodes = new Map(
    dateKeys.map((tanggal) => [
      tanggal,
      new Set(rawKeluar.filter((item) => item.tanggal === tanggal).map((item) => item.kodeBarang)),
    ]),
  );
  const quietDates = new Set(dailyPlans.filter((day) => day.quiet).map((day) => day.tanggal));
  const rawMasuk: RawMasuk[] = [];
  const restockPerWeek = new Map<string, number>();
  function restockWeekKey(tanggal: string) {
    const date = new Date(tanggal + "T00:00:00Z");
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNumber = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + yearStart.getUTCDay() + 1) / 7);
    return date.getUTCFullYear() + "-W" + String(weekNumber).padStart(2, "0");
  }
  function placeRestock(item: BarangConfig, preferredIndex: number, packs: number) {
    for (let index = preferredIndex; index >= 0; index -= 1) {
      const tanggal = dateKeys[index]!;
      if (quietDates.has(tanggal)) continue;
      const week = restockWeekKey(tanggal);
      if ((restockPerWeek.get(week) ?? 0) >= 5) continue;
      const codes = dayCodes.get(tanggal)!;
      const alreadySameItem = rawMasuk.some((event) => event.tanggal === tanggal && event.kodeBarang === item.kodeBarang);
      if (alreadySameItem || (!codes.has(item.kodeBarang) && codes.size >= 11)) {
        continue;
      }
      const jumlah = packs * item.packSize;
      rawMasuk.push({
        tanggal,
        kodeBarang: item.kodeBarang,
        jumlah,
        keterangan: "Restock " + item.namaBarang.toLowerCase() + " dari supplier (" + packs + " " + item.pembelian + ")",
      });
      codes.add(item.kodeBarang);
      restockPerWeek.set(week, (restockPerWeek.get(week) ?? 0) + 1);
      return true;
    }
    return false;
  }

  for (const item of barangConfig) {
    let packsLeft = inboundPacks.get(item.kodeBarang) ?? 0;
    let stock = item.stokAwal;
    for (let index = 0; index < dateKeys.length && packsLeft > 0; index += 1) {
      const tanggal = dateKeys[index]!;
      const demand = outgoingByDateAndCode.get(tanggal + "|" + item.kodeBarang) ?? 0;
      if (stock - demand < item.packSize) {
        const wanted = Math.max(1, Math.ceil((item.packSize * 4 + demand - stock) / item.packSize));
        const packs = Math.min(5, packsLeft, wanted);
        if (!placeRestock(item, index, packs)) {
          throw new Error("Jadwal restock penuh untuk " + item.kodeBarang + ".");
        }
        packsLeft -= packs;
        stock += packs * item.packSize;
      }
      stock -= demand;
      if (stock < 0) {
        throw new Error("Stok negatif selama simulasi untuk " + item.kodeBarang + ".");
      }
    }
    while (packsLeft > 0) {
      const packs = Math.min(5, packsLeft);
      if (!placeRestock(item, dateKeys.length - 1, packs)) {
        throw new Error("Sisa restock tidak dapat dijadwalkan untuk " + item.kodeBarang + ".");
      }
      packsLeft -= packs;
    }
  }

  const supplierCodes = ["SUP-001", "SUP-002", "SUP-003"];
  const sortedMasuk = [...rawMasuk].sort(
    (a, b) => a.tanggal.localeCompare(b.tanggal) || a.kodeBarang.localeCompare(b.kodeBarang),
  );
  const barangMasuk = sortedMasuk.map((item, index) => ({
    tanggal: item.tanggal,
    kodeBarang: item.kodeBarang,
    kodeSupplier: supplierCodes[index % supplierCodes.length]!,
    jumlah: item.jumlah,
    keterangan: item.keterangan,
    userKey: index % 2 === 0 ? "admin" : "gudang",
  }));

  const barangKeluar = [...rawKeluar]
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.kodeBarang.localeCompare(b.kodeBarang))
    .map((item, index) => ({
      tanggal: item.tanggal,
      kodeBarang: item.kodeBarang,
      jumlah: item.jumlah,
      keterangan: item.keterangan,
      userKey: index % 2 === 0 ? "admin" : "gudang",
    }));

  return { barangMasuk, barangKeluar, endingStocks };
}

function monthOf(tanggal: string) {
  return tanggal.slice(0, 7);
}

function printSummary(
  masuk: Array<{ tanggal: string }>,
  keluar: Array<{ tanggal: string }>,
) {
  const months = ["2026-09", "2026-10", "2026-11", "2026-12"];
  for (const month of months) {
    const masukMonth = masuk.filter((item) => monthOf(item.tanggal) === month);
    const keluarMonth = keluar.filter((item) => monthOf(item.tanggal) === month);
    const days = new Set([...masukMonth, ...keluarMonth].map((item) => item.tanggal));
    console.log(
      `${month}: masuk=${masukMonth.length}, keluar=${keluarMonth.length}, hari-berbeda=${days.size}`,
    );
  }
}

async function runSeedTransaksi(): Promise<void> {
  const { barangMasuk, barangKeluar, endingStocks } = buildTransaksi();

  const admin = await db.orm.public.User.where({ username: "admin" }).first();
  const gudang = await db.orm.public.User.where({ username: "gudang" }).first();
  if (!admin || !gudang) {
    throw new Error("User admin/gudang tidak ditemukan. Jalankan seed user dulu.");
  }
  const userIdByKey: Record<string, number> = { admin: admin.id, gudang: gudang.id };

  const existingMasuk = await db.orm.public.BarangMasuk.all();
  const existingKeluar = await db.orm.public.BarangKeluar.all();
  if (existingMasuk.length > 0 || existingKeluar.length > 0) {
    console.log("Riwayat sudah ada, dilewati");
    return;
  }

  await db.transaction(async (tx) => {
    const barangRows = await tx.orm.public.Barang.all();
    const stokDb = new Map(barangRows.map((item) => [item.kodeBarang, item.stok]));

    for (const config of barangConfig) {
      const stokAkhirDb = stokDb.get(config.kodeBarang);
      if (stokAkhirDb === undefined) {
        throw new Error(`Barang ${config.kodeBarang} tidak ditemukan di database.`);
      }
      const totalMasuk = barangMasuk
        .filter((item) => item.kodeBarang === config.kodeBarang)
        .reduce((sum, item) => sum + item.jumlah, 0);
      const totalKeluar = barangKeluar
        .filter((item) => item.kodeBarang === config.kodeBarang)
        .reduce((sum, item) => sum + item.jumlah, 0);
      const stokAwal = stokAkhirDb - totalMasuk + totalKeluar;

      const expectedEnd = endingStocks.get(config.kodeBarang);
      if (expectedEnd !== stokAkhirDb) {
        throw new Error(
          `Stok akhir DB tidak cocok untuk ${config.kodeBarang}: DB=${stokAkhirDb}, generator=${expectedEnd ?? "?"}.`,
        );
      }

      const events = [
        ...barangMasuk
          .filter((item) => item.kodeBarang === config.kodeBarang)
          .map((item) => ({ tanggal: item.tanggal, delta: item.jumlah })),
        ...barangKeluar
          .filter((item) => item.kodeBarang === config.kodeBarang)
          .map((item) => ({ tanggal: item.tanggal, delta: -item.jumlah })),
      ].sort((a, b) => a.tanggal.localeCompare(b.tanggal));

      let running = stokAwal;
      for (const event of events) {
        running += event.delta;
        if (running < 0) {
          throw new Error(
            `Stok negatif untuk ${config.kodeBarang} pada ${event.tanggal} (saldo ${running}).`,
          );
        }
      }
      if (running !== stokAkhirDb) {
        throw new Error(
          `Saldo akhir tidak cocok untuk ${config.kodeBarang}: simulasi=${running}, DB=${stokAkhirDb}.`,
        );
      }
    }

    for (const item of barangMasuk) {
      await tx.orm.public.BarangMasuk.create({
        tanggal: new Date(`${item.tanggal}T00:00:00.000Z`),
        kodeBarang: item.kodeBarang,
        kodeSupplier: item.kodeSupplier,
        jumlah: item.jumlah,
        keterangan: item.keterangan,
        userId: userIdByKey[item.userKey]!,
      });
    }

    for (const item of barangKeluar) {
      await tx.orm.public.BarangKeluar.create({
        tanggal: new Date(`${item.tanggal}T00:00:00.000Z`),
        kodeBarang: item.kodeBarang,
        jumlah: item.jumlah,
        keterangan: item.keterangan,
        userId: userIdByKey[item.userKey]!,
      });
    }
  });

  printSummary(barangMasuk, barangKeluar);
  console.log(`Total masuk: ${barangMasuk.length}, total keluar: ${barangKeluar.length}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await runSeedTransaksi();
  } finally {
    await db.close();
  }
}
