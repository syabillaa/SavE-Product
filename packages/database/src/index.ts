import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { compare } from "bcryptjs";
import jwt from "jsonwebtoken";

import {
  allowRoles,
  verifyToken,
  type AuthenticatedRequest,
} from "./auth/middleware";
import { db } from "./prisma/db";
import { listUsers } from "./prisma/users";

const port = Number(process.env.PORT ?? 3000);
const viteOrigin = "http://localhost:5173";
const maxLoginBodyBytes = 100 * 1024;
const maxBarangBodyBytes = 100 * 1024;
const maxSupplierBodyBytes = 100 * 1024;
const maxTransaksiBodyBytes = 100 * 1024;

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

class PayloadTooLargeError extends Error {}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  return readJsonBodyWithLimit(request, maxLoginBodyBytes);
}

async function readJsonBodyWithLimit(
  request: IncomingMessage,
  maxBytes: number,
): Promise<unknown> {
  let body = "";
  let size = 0;

  for await (const chunk of request) {
    const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
    size += Buffer.byteLength(text, "utf8");
    if (size > maxBytes) {
      request.resume();
      throw new PayloadTooLargeError();
    }
    body += text;
  }

  return JSON.parse(body);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength;
}

function validHarga(value: unknown): value is string {
  return typeof value === "string" &&
    /^\d{1,10}(?:\.\d{1,2})?$/.test(value);
}

function sqlState(error: unknown): string | undefined {
  if (!isRecord(error)) return undefined;
  return typeof error.sqlState === "string" ? error.sqlState : undefined;
}

async function handleCreateBarang(
  request: IncomingMessage,
  response: ServerResponse,
  userId: number,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxBarangBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }

  if (
    !isRecord(body) ||
    !validText(body.kodeBarang, 20) ||
    !validText(body.namaBarang, 100) ||
    !validText(body.kategori, 50) ||
    !validText(body.satuan, 20) ||
    (body.harga !== undefined && !validHarga(body.harga))
  ) {
    sendJson(response, 400, { error: "Data barang tidak valid" });
    return;
  }

  const kodeBarang = body.kodeBarang.trim();
  try {
    const existing = await db.orm.public.Barang
      .where({ kodeBarang })
      .first();
    if (existing) {
      sendJson(response, 409, { error: "Kode barang sudah dipakai" });
      return;
    }

    const barang = await db.orm.public.Barang.create({
      kodeBarang,
      namaBarang: body.namaBarang.trim(),
      kategori: body.kategori.trim(),
      satuan: body.satuan.trim(),
      harga: body.harga === undefined ? "0" : body.harga,
      stok: 0,
      userId,
    });
    sendJson(response, 201, barang);
  } catch (error) {
    if (sqlState(error) === "23505") {
      sendJson(response, 409, { error: "Kode barang sudah dipakai" });
      return;
    }
    console.error("Failed to create barang:", error);
    sendJson(response, 500, { error: "Tidak dapat membuat barang" });
  }
}

async function handleUpdateBarang(
  kodeBarang: string,
  request: IncomingMessage,
  response: ServerResponse,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxBarangBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }
  if (!isRecord(body)) {
    sendJson(response, 400, { error: "Data barang tidak valid" });
    return;
  }

  const changes: {
    namaBarang?: string;
    kategori?: string;
    satuan?: string;
    harga?: string;
  } = {};
  for (const field of ["namaBarang", "kategori", "satuan"] as const) {
    if (field in body) {
      const limit = field === "namaBarang" ? 100 : field === "kategori" ? 50 : 20;
      if (!validText(body[field], limit)) {
        sendJson(response, 400, { error: "Data barang tidak valid" });
        return;
      }
      changes[field] = body[field].trim();
    }
  }
  if ("harga" in body) {
    if (!validHarga(body.harga)) {
      sendJson(response, 400, { error: "Data barang tidak valid" });
      return;
    }
    changes.harga = body.harga;
  }
  if (Object.keys(changes).length === 0) {
    const existing = await db.orm.public.Barang.where({ kodeBarang }).first();
    if (!existing) {
      sendJson(response, 404, { error: "Barang tidak ditemukan" });
      return;
    }
    sendJson(response, 200, existing);
    return;
  }

  try {
    const barang = await db.orm.public.Barang
      .where({ kodeBarang })
      .update(changes);
    if (!barang) {
      sendJson(response, 404, { error: "Barang tidak ditemukan" });
      return;
    }
    sendJson(response, 200, barang);
  } catch (error) {
    console.error("Failed to update barang:", error);
    sendJson(response, 500, { error: "Tidak dapat mengubah barang" });
  }
}

async function handleDeleteBarang(kodeBarang: string, response: ServerResponse) {
  try {
    const barang = await db.orm.public.Barang
      .where({ kodeBarang })
      .delete();
    if (!barang) {
      sendJson(response, 404, { error: "Barang tidak ditemukan" });
      return;
    }
    sendJson(response, 200, { ok: true });
  } catch (error) {
    if (sqlState(error) === "23503") {
      sendJson(response, 409, {
        error: "Barang sudah punya riwayat transaksi dan tidak bisa dihapus",
      });
      return;
    }
    console.error("Failed to delete barang:", error);
    sendJson(response, 500, { error: "Tidak dapat menghapus barang" });
  }
}

async function handleCreateSupplier(
  request: IncomingMessage,
  response: ServerResponse,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxSupplierBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }

  if (
    !isRecord(body) ||
    !validText(body.kodeSupplier, 20) ||
    !validText(body.namaSupplier, 100) ||
    (body.kontak !== undefined &&
      body.kontak !== null &&
      (typeof body.kontak !== "string" || body.kontak.length > 20)) ||
    (body.alamat !== undefined &&
      body.alamat !== null &&
      typeof body.alamat !== "string")
  ) {
    sendJson(response, 400, { error: "Data supplier tidak valid" });
    return;
  }

  const kodeSupplier = body.kodeSupplier.trim();
  try {
    const existing = await db.orm.public.Supplier
      .where({ kodeSupplier })
      .first();
    if (existing) {
      sendJson(response, 409, { error: "Kode supplier sudah dipakai" });
      return;
    }

    const supplier = await db.orm.public.Supplier.create({
      kodeSupplier,
      namaSupplier: body.namaSupplier.trim(),
      kontak: typeof body.kontak === "string" && body.kontak.trim()
        ? body.kontak.trim()
        : null,
      alamat: typeof body.alamat === "string" && body.alamat.trim()
        ? body.alamat.trim()
        : null,
    });
    sendJson(response, 201, supplier);
  } catch (error) {
    if (sqlState(error) === "23505") {
      sendJson(response, 409, { error: "Kode supplier sudah dipakai" });
      return;
    }
    console.error("Failed to create supplier:", error);
    sendJson(response, 500, { error: "Tidak dapat membuat supplier" });
  }
}

async function handleUpdateSupplier(
  kodeSupplier: string,
  request: IncomingMessage,
  response: ServerResponse,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxSupplierBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }
  if (!isRecord(body)) {
    sendJson(response, 400, { error: "Data supplier tidak valid" });
    return;
  }

  const changes: {
    namaSupplier?: string;
    kontak?: string | null;
    alamat?: string | null;
  } = {};
  if ("namaSupplier" in body) {
    if (!validText(body.namaSupplier, 100)) {
      sendJson(response, 400, { error: "Data supplier tidak valid" });
      return;
    }
    changes.namaSupplier = body.namaSupplier.trim();
  }
  if ("kontak" in body) {
    if (
      body.kontak !== null &&
      (typeof body.kontak !== "string" || body.kontak.length > 20)
    ) {
      sendJson(response, 400, { error: "Data supplier tidak valid" });
      return;
    }
    changes.kontak = typeof body.kontak === "string" && body.kontak.trim()
      ? body.kontak.trim()
      : null;
  }
  if ("alamat" in body) {
    if (body.alamat !== null && typeof body.alamat !== "string") {
      sendJson(response, 400, { error: "Data supplier tidak valid" });
      return;
    }
    changes.alamat = typeof body.alamat === "string" && body.alamat.trim()
      ? body.alamat.trim()
      : null;
  }

  try {
    if (Object.keys(changes).length === 0) {
      const supplier = await db.orm.public.Supplier
        .where({ kodeSupplier })
        .first();
      if (!supplier) {
        sendJson(response, 404, { error: "Supplier tidak ditemukan" });
        return;
      }
      sendJson(response, 200, supplier);
      return;
    }

    const supplier = await db.orm.public.Supplier
      .where({ kodeSupplier })
      .update(changes);
    if (!supplier) {
      sendJson(response, 404, { error: "Supplier tidak ditemukan" });
      return;
    }
    sendJson(response, 200, supplier);
  } catch (error) {
    console.error("Failed to update supplier:", error);
    sendJson(response, 500, { error: "Tidak dapat mengubah supplier" });
  }
}

async function handleDeleteSupplier(
  kodeSupplier: string,
  response: ServerResponse,
) {
  try {
    const supplier = await db.orm.public.Supplier
      .where({ kodeSupplier })
      .delete();
    if (!supplier) {
      sendJson(response, 404, { error: "Supplier tidak ditemukan" });
      return;
    }
    sendJson(response, 200, { ok: true });
  } catch (error) {
    if (sqlState(error) === "23503") {
      sendJson(response, 409, {
        error: "Supplier sudah punya riwayat barang masuk dan tidak bisa dihapus",
      });
      return;
    }
    console.error("Failed to delete supplier:", error);
    sendJson(response, 500, { error: "Tidak dapat menghapus supplier" });
  }
}

function validTanggal(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validJumlah(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function validKeterangan(value: unknown): value is string | undefined {
  return value === undefined || (typeof value === "string" && value.length <= 500);
}

function parseTransaksiId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function formatTransaksi<T extends {
  id: number;
  tanggal: Date;
  kodeBarang: string;
  jumlah: number;
  keterangan: string | null;
  userId: number;
}>(item: T, kodeSupplier?: string) {
  return {
    id: item.id,
    tanggal: item.tanggal.toISOString().slice(0, 10),
    kodeBarang: item.kodeBarang,
    ...(kodeSupplier === undefined ? {} : { kodeSupplier }),
    jumlah: item.jumlah,
    keterangan: item.keterangan,
    userId: item.userId,
  };
}

async function handleListTransaksi(
  jenis: "masuk" | "keluar",
  response: ServerResponse,
) {
  try {
    if (jenis === "masuk") {
      const rows = await db.orm.public.BarangMasuk
        .all();
      rows.sort(
        (a, b) =>
          b.tanggal.getTime() - a.tanggal.getTime() ||
          b.id - a.id,
      );
      sendJson(
        response,
        200,
        rows.map((item) => formatTransaksi(item, item.kodeSupplier)),
      );
      return;
    }

    const rows = await db.orm.public.BarangKeluar
      .all();
    rows.sort(
      (a, b) =>
        b.tanggal.getTime() - a.tanggal.getTime() ||
        b.id - a.id,
    );
    sendJson(response, 200, rows.map((item) => formatTransaksi(item)));
  } catch (error) {
    console.error(`Failed to query barang ${jenis}:`, error);
    sendJson(response, 500, { error: "Tidak dapat mengambil daftar transaksi" });
  }
}

async function handleCreateBarangMasuk(
  request: IncomingMessage,
  response: ServerResponse,
  userId: number,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxTransaksiBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }
  if (
    !isRecord(body) ||
    !validTanggal(body.tanggal) ||
    !validText(body.kodeBarang, 20) ||
    !validText(body.kodeSupplier, 20) ||
    !validJumlah(body.jumlah) ||
    !validKeterangan(body.keterangan)
  ) {
    sendJson(response, 400, { error: "Data barang masuk tidak valid" });
    return;
  }

  const kodeBarang = body.kodeBarang.trim();
  const kodeSupplier = body.kodeSupplier.trim();
  try {
    const result = await db.transaction(async (tx) => {
      const barang = await tx.orm.public.Barang
        .where({ kodeBarang })
        .first();
      if (!barang) throw Object.assign(new Error("Barang tidak ditemukan"), { status: 404 });

      const supplier = await tx.orm.public.Supplier
        .where({ kodeSupplier })
        .first();
      if (!supplier) throw Object.assign(new Error("Supplier tidak ditemukan"), { status: 404 });

      const updatedBarang = await tx.orm.public.Barang
        .where({ kodeBarang })
        .update({ stok: barang.stok + body.jumlah });
      if (!updatedBarang) throw new Error("Barang tidak ditemukan");

      const transaksi = await tx.orm.public.BarangMasuk.create({
        tanggal: new Date(`${body.tanggal}T00:00:00.000Z`),
        kodeBarang,
        kodeSupplier,
        jumlah: body.jumlah,
        keterangan: typeof body.keterangan === "string" && body.keterangan.trim()
          ? body.keterangan.trim()
          : null,
        userId,
      });
      return { transaksi, stok: updatedBarang.stok };
    });
    sendJson(response, 201, {
      ...formatTransaksi(result.transaksi, result.transaksi.kodeSupplier),
      stok: result.stok,
    });
  } catch (error) {
    const status = isRecord(error) && typeof error.status === "number" ? error.status : 500;
    if (status === 404) {
      sendJson(response, 404, { error: error instanceof Error ? error.message : "Data tidak ditemukan" });
      return;
    }
    console.error("Failed to create barang masuk:", error);
    sendJson(response, 500, { error: "Tidak dapat mencatat barang masuk" });
  }
}

async function handleCreateBarangKeluar(
  request: IncomingMessage,
  response: ServerResponse,
  userId: number,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxTransaksiBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }
  if (
    !isRecord(body) ||
    !validTanggal(body.tanggal) ||
    !validText(body.kodeBarang, 20) ||
    !validJumlah(body.jumlah) ||
    !validKeterangan(body.keterangan)
  ) {
    sendJson(response, 400, { error: "Data barang keluar tidak valid" });
    return;
  }

  const kodeBarang = body.kodeBarang.trim();
  try {
    const result = await db.transaction(async (tx) => {
      const barang = await tx.orm.public.Barang
        .where({ kodeBarang })
        .first();
      if (!barang) throw Object.assign(new Error("Barang tidak ditemukan"), { status: 404 });
      if (barang.stok < body.jumlah) {
        throw Object.assign(
          new Error(`Stok tidak cukup. Stok sekarang ${barang.stok} ${barang.satuan ?? ""}`.trim()),
          { status: 409 },
        );
      }

      const updatedBarang = await tx.orm.public.Barang
        .where({ kodeBarang })
        .update({ stok: barang.stok - body.jumlah });
      if (!updatedBarang) throw new Error("Barang tidak ditemukan");

      const transaksi = await tx.orm.public.BarangKeluar.create({
        tanggal: new Date(`${body.tanggal}T00:00:00.000Z`),
        kodeBarang,
        jumlah: body.jumlah,
        keterangan: typeof body.keterangan === "string" && body.keterangan.trim()
          ? body.keterangan.trim()
          : null,
        userId,
      });
      return { transaksi, stok: updatedBarang.stok };
    });
    sendJson(response, 201, {
      ...formatTransaksi(result.transaksi),
      stok: result.stok,
    });
  } catch (error) {
    const status = isRecord(error) && typeof error.status === "number" ? error.status : 500;
    if (status === 404 || status === 409) {
      sendJson(response, status, { error: error instanceof Error ? error.message : "Permintaan ditolak" });
      return;
    }
    console.error("Failed to create barang keluar:", error);
    sendJson(response, 500, { error: "Tidak dapat mencatat barang keluar" });
  }
}

async function handleUpdateBarangMasuk(
  id: number,
  request: IncomingMessage,
  response: ServerResponse,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxTransaksiBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }
  if (!isRecord(body)) {
    sendJson(response, 400, { error: "Data barang masuk tidak valid" });
    return;
  }
  const hasTanggal = "tanggal" in body;
  const hasJumlah = "jumlah" in body;
  const hasKeterangan = "keterangan" in body;
  const hasKodeSupplier = "kodeSupplier" in body;
  if (hasTanggal && !validTanggal(body.tanggal)) {
    sendJson(response, 400, { error: "Data barang masuk tidak valid" });
    return;
  }
  if (hasJumlah && !validJumlah(body.jumlah)) {
    sendJson(response, 400, { error: "Data barang masuk tidak valid" });
    return;
  }
  if (hasKeterangan && !validKeterangan(body.keterangan)) {
    sendJson(response, 400, { error: "Data barang masuk tidak valid" });
    return;
  }
  if (hasKodeSupplier && !validText(body.kodeSupplier, 20)) {
    sendJson(response, 400, { error: "Data barang masuk tidak valid" });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const existing = await tx.orm.public.BarangMasuk.where({ id }).first();
      if (!existing) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      const barang = await tx.orm.public.Barang.where({ kodeBarang: existing.kodeBarang }).first();
      if (!barang) throw Object.assign(new Error("Barang tidak ditemukan"), { status: 404 });

      const nextTanggal = hasTanggal ? (body.tanggal as string) : existing.tanggal.toISOString().slice(0, 10);
      const nextJumlah = hasJumlah ? (body.jumlah as number) : existing.jumlah;
      const nextKeterangan = hasKeterangan
        ? (typeof body.keterangan === "string" && body.keterangan.trim() ? body.keterangan.trim() : null)
        : existing.keterangan;
      const nextKodeSupplier = hasKodeSupplier ? (body.kodeSupplier as string).trim() : existing.kodeSupplier;

      if (hasKodeSupplier) {
        const supplier = await tx.orm.public.Supplier.where({ kodeSupplier: nextKodeSupplier }).first();
        if (!supplier) throw Object.assign(new Error("Supplier tidak ditemukan"), { status: 404 });
      }

      const delta = nextJumlah - existing.jumlah;
      let stokBaru = barang.stok;
      if (delta !== 0) {
        stokBaru = barang.stok + delta;
        if (stokBaru < 0) {
          throw Object.assign(
            new Error(`Stok tidak cukup untuk perubahan ini. Stok sekarang ${barang.stok} ${barang.satuan ?? ""}`.trim()),
            { status: 409 },
          );
        }
        const updatedBarang = await tx.orm.public.Barang
          .where({ kodeBarang: existing.kodeBarang })
          .update({ stok: stokBaru });
        if (!updatedBarang) throw new Error("Barang tidak ditemukan");
        stokBaru = updatedBarang.stok;
      }

      const transaksi = await tx.orm.public.BarangMasuk
        .where({ id })
        .update({
          tanggal: new Date(`${nextTanggal}T00:00:00.000Z`),
          jumlah: nextJumlah,
          keterangan: nextKeterangan,
          kodeSupplier: nextKodeSupplier,
        });
      if (!transaksi) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      return { transaksi, stok: stokBaru };
    });
    sendJson(response, 200, {
      ...formatTransaksi(result.transaksi, result.transaksi.kodeSupplier),
      stok: result.stok,
    });
  } catch (error) {
    const status = isRecord(error) && typeof error.status === "number" ? error.status : 500;
    if (status === 404 || status === 409) {
      sendJson(response, status, { error: error instanceof Error ? error.message : "Permintaan ditolak" });
      return;
    }
    console.error("Failed to update barang masuk:", error);
    sendJson(response, 500, { error: "Tidak dapat mengubah barang masuk" });
  }
}

async function handleDeleteBarangMasuk(id: number, response: ServerResponse) {
  try {
    const result = await db.transaction(async (tx) => {
      const existing = await tx.orm.public.BarangMasuk.where({ id }).first();
      if (!existing) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      const barang = await tx.orm.public.Barang.where({ kodeBarang: existing.kodeBarang }).first();
      if (!barang) throw Object.assign(new Error("Barang tidak ditemukan"), { status: 404 });

      const stokBaru = barang.stok - existing.jumlah;
      if (stokBaru < 0) {
        throw Object.assign(
          new Error("Transaksi tidak bisa dihapus karena stok akan menjadi negatif"),
          { status: 409 },
        );
      }

      const updatedBarang = await tx.orm.public.Barang
        .where({ kodeBarang: existing.kodeBarang })
        .update({ stok: stokBaru });
      if (!updatedBarang) throw new Error("Barang tidak ditemukan");

      const deleted = await tx.orm.public.BarangMasuk.where({ id }).delete();
      if (!deleted) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      return { stok: updatedBarang.stok };
    });
    sendJson(response, 200, { ok: true, stok: result.stok });
  } catch (error) {
    const status = isRecord(error) && typeof error.status === "number" ? error.status : 500;
    if (status === 404 || status === 409) {
      sendJson(response, status, { error: error instanceof Error ? error.message : "Permintaan ditolak" });
      return;
    }
    console.error("Failed to delete barang masuk:", error);
    sendJson(response, 500, { error: "Tidak dapat menghapus barang masuk" });
  }
}

async function handleUpdateBarangKeluar(
  id: number,
  request: IncomingMessage,
  response: ServerResponse,
) {
  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxTransaksiBodyBytes);
  } catch {
    sendJson(response, 400, { error: "Body JSON tidak valid atau terlalu besar" });
    return;
  }
  if (!isRecord(body)) {
    sendJson(response, 400, { error: "Data barang keluar tidak valid" });
    return;
  }
  const hasTanggal = "tanggal" in body;
  const hasJumlah = "jumlah" in body;
  const hasKeterangan = "keterangan" in body;
  if (hasTanggal && !validTanggal(body.tanggal)) {
    sendJson(response, 400, { error: "Data barang keluar tidak valid" });
    return;
  }
  if (hasJumlah && !validJumlah(body.jumlah)) {
    sendJson(response, 400, { error: "Data barang keluar tidak valid" });
    return;
  }
  if (hasKeterangan && !validKeterangan(body.keterangan)) {
    sendJson(response, 400, { error: "Data barang keluar tidak valid" });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const existing = await tx.orm.public.BarangKeluar.where({ id }).first();
      if (!existing) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      const barang = await tx.orm.public.Barang.where({ kodeBarang: existing.kodeBarang }).first();
      if (!barang) throw Object.assign(new Error("Barang tidak ditemukan"), { status: 404 });

      const nextTanggal = hasTanggal ? (body.tanggal as string) : existing.tanggal.toISOString().slice(0, 10);
      const nextJumlah = hasJumlah ? (body.jumlah as number) : existing.jumlah;
      const nextKeterangan = hasKeterangan
        ? (typeof body.keterangan === "string" && body.keterangan.trim() ? body.keterangan.trim() : null)
        : existing.keterangan;

      const delta = nextJumlah - existing.jumlah;
      let stokBaru = barang.stok;
      if (delta !== 0) {
        stokBaru = barang.stok - delta;
        if (stokBaru < 0) {
          throw Object.assign(
            new Error(`Stok tidak cukup untuk perubahan ini. Stok sekarang ${barang.stok} ${barang.satuan ?? ""}`.trim()),
            { status: 409 },
          );
        }
        const updatedBarang = await tx.orm.public.Barang
          .where({ kodeBarang: existing.kodeBarang })
          .update({ stok: stokBaru });
        if (!updatedBarang) throw new Error("Barang tidak ditemukan");
        stokBaru = updatedBarang.stok;
      }

      const transaksi = await tx.orm.public.BarangKeluar
        .where({ id })
        .update({
          tanggal: new Date(`${nextTanggal}T00:00:00.000Z`),
          jumlah: nextJumlah,
          keterangan: nextKeterangan,
        });
      if (!transaksi) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      return { transaksi, stok: stokBaru };
    });
    sendJson(response, 200, {
      ...formatTransaksi(result.transaksi),
      stok: result.stok,
    });
  } catch (error) {
    const status = isRecord(error) && typeof error.status === "number" ? error.status : 500;
    if (status === 404 || status === 409) {
      sendJson(response, status, { error: error instanceof Error ? error.message : "Permintaan ditolak" });
      return;
    }
    console.error("Failed to update barang keluar:", error);
    sendJson(response, 500, { error: "Tidak dapat mengubah barang keluar" });
  }
}

async function handleDeleteBarangKeluar(id: number, response: ServerResponse) {
  try {
    const result = await db.transaction(async (tx) => {
      const existing = await tx.orm.public.BarangKeluar.where({ id }).first();
      if (!existing) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      const barang = await tx.orm.public.Barang.where({ kodeBarang: existing.kodeBarang }).first();
      if (!barang) throw Object.assign(new Error("Barang tidak ditemukan"), { status: 404 });

      const stokBaru = barang.stok + existing.jumlah;
      const updatedBarang = await tx.orm.public.Barang
        .where({ kodeBarang: existing.kodeBarang })
        .update({ stok: stokBaru });
      if (!updatedBarang) throw new Error("Barang tidak ditemukan");

      const deleted = await tx.orm.public.BarangKeluar.where({ id }).delete();
      if (!deleted) throw Object.assign(new Error("Transaksi tidak ditemukan"), { status: 404 });
      return { stok: updatedBarang.stok };
    });
    sendJson(response, 200, { ok: true, stok: result.stok });
  } catch (error) {
    const status = isRecord(error) && typeof error.status === "number" ? error.status : 500;
    if (status === 404) {
      sendJson(response, 404, { error: error instanceof Error ? error.message : "Transaksi tidak ditemukan" });
      return;
    }
    console.error("Failed to delete barang keluar:", error);
    sendJson(response, 500, { error: "Tidak dapat menghapus barang keluar" });
  }
}

function isLoginBody(value: unknown): value is { username: string; password: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "username" in value &&
    typeof value.username === "string" &&
    "password" in value &&
    typeof value.password === "string"
  );
}

async function handleLogin(request: IncomingMessage, response: ServerResponse) {
  let body: unknown;

  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      sendJson(response, 413, { error: "Request body too large" });
    } else {
      sendJson(response, 400, { error: "Invalid JSON body" });
    }
    return;
  }

  if (!isLoginBody(body)) {
    sendJson(response, 400, { error: "Invalid login body" });
    return;
  }

  try {
    const user = await db.orm.public.User
      .where((row) => row.username.eq(body.username))
      .select("id", "nama", "password", "role")
      .first();

    if (!user || !(await compare(body.password, user.password))) {
      sendJson(response, 401, { error: "Username atau password salah" });
      return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      sendJson(response, 500, { error: "JWT_SECRET is not configured" });
      return;
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      secret,
      { expiresIn: "8h" },
    );

    sendJson(response, 200, {
      token,
      user: { id: user.id, nama: user.nama, role: user.role },
    });
  } catch (error) {
    console.error("Login failed:", error);
    sendJson(response, 500, { error: "Could not log in." });
  }
}

async function handleBarang(response: ServerResponse) {
  try {
    const barang = await db.orm.public.Barang
      .select("kodeBarang", "namaBarang", "kategori", "satuan", "harga", "stok")
      .orderBy((item) => item.kodeBarang.asc())
      .all();

    sendJson(response, 200, barang);
  } catch (error) {
    console.error("Failed to query barang:", error);
    sendJson(response, 500, { error: "Could not query barang." });
  }
}

async function handleSuppliers(response: ServerResponse) {
  try {
    const suppliers = await db.orm.public.Supplier
      .select("kodeSupplier", "namaSupplier", "kontak", "alamat")
      .orderBy((item) => item.kodeSupplier.asc())
      .all();

    sendJson(response, 200, suppliers);
  } catch (error) {
    console.error("Failed to query suppliers:", error);
    sendJson(response, 500, { error: "Could not query suppliers." });
  }
}

async function handleSupplier(kodeSupplier: string, response: ServerResponse) {
  try {
    const supplier = await db.orm.public.Supplier
      .where((item) => item.kodeSupplier.eq(kodeSupplier))
      .select("kodeSupplier", "namaSupplier", "kontak", "alamat")
      .first();

    if (!supplier) {
      sendJson(response, 404, { error: "Supplier tidak ditemukan" });
      return;
    }

    sendJson(response, 200, supplier);
  } catch (error) {
    console.error("Failed to query supplier:", error);
    sendJson(response, 500, { error: "Could not query supplier." });
  }
}

createServer(async (request, response) => {
  const origin = request.headers.origin;
  if (origin) response.setHeader("Vary", "Origin");

  if (origin === viteOrigin) {
    response.setHeader("Access-Control-Allow-Origin", viteOrigin);
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
  const barangMatch = /^\/api\/barang\/([^/]+)$/.exec(pathname);
  const supplierMatch = /^\/api\/supplier\/([^/]+)$/.exec(pathname);
  const barangMasukMatch = /^\/api\/barang-masuk\/([^/]+)$/.exec(pathname);
  const barangKeluarMatch = /^\/api\/barang-keluar\/([^/]+)$/.exec(pathname);

  if (request.method === "POST" && pathname === "/api/supplier") {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin")(authRequest, response, () => {
        void handleCreateSupplier(request, response);
      });
    });
    return;
  }

  if (
    request.method === "GET" &&
    (pathname === "/api/barang-masuk" || pathname === "/api/barang-keluar")
  ) {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin", "kepala_gudang")(authRequest, response, () => {
        void handleListTransaksi(
          pathname === "/api/barang-masuk" ? "masuk" : "keluar",
          response,
        );
      });
    });
    return;
  }

  if (
    request.method === "POST" &&
    (pathname === "/api/barang-masuk" || pathname === "/api/barang-keluar")
  ) {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin", "kepala_gudang")(authRequest, response, () => {
        const userId = authRequest.auth!.id;
        if (pathname === "/api/barang-masuk") {
          void handleCreateBarangMasuk(request, response, userId);
        } else {
          void handleCreateBarangKeluar(request, response, userId);
        }
      });
    });
    return;
  }

  if (
    (barangMasukMatch || barangKeluarMatch) &&
    ["PATCH", "DELETE"].includes(request.method ?? "")
  ) {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin", "kepala_gudang")(authRequest, response, () => {
        const rawId = decodeURIComponent((barangMasukMatch ?? barangKeluarMatch)![1]);
        const id = parseTransaksiId(rawId);
        if (id === null) {
          sendJson(response, 400, { error: "ID transaksi tidak valid" });
          return;
        }
        if (barangMasukMatch) {
          if (request.method === "PATCH") {
            void handleUpdateBarangMasuk(id, request, response);
          } else {
            void handleDeleteBarangMasuk(id, response);
          }
        } else {
          if (request.method === "PATCH") {
            void handleUpdateBarangKeluar(id, request, response);
          } else {
            void handleDeleteBarangKeluar(id, response);
          }
        }
      });
    });
    return;
  }

  if (
    supplierMatch &&
    ["PATCH", "DELETE"].includes(request.method ?? "")
  ) {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin")(authRequest, response, () => {
        const kodeSupplier = decodeURIComponent(supplierMatch[1]);
        if (request.method === "PATCH") {
          void handleUpdateSupplier(kodeSupplier, request, response);
        } else {
          void handleDeleteSupplier(kodeSupplier, response);
        }
      });
    });
    return;
  }

  if (request.method === "POST" && pathname === "/api/barang") {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin", "kepala_gudang")(authRequest, response, () => {
        void handleCreateBarang(request, response, authRequest.auth!.id);
      });
    });
    return;
  }

  if (barangMatch && ["PATCH", "DELETE"].includes(request.method ?? "")) {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      const allowedRoles = request.method === "DELETE"
        ? allowRoles("admin")
        : allowRoles("admin", "kepala_gudang");
      allowedRoles(authRequest, response, () => {
        const kodeBarang = decodeURIComponent(barangMatch[1]);
        if (request.method === "PATCH") {
          void handleUpdateBarang(kodeBarang, request, response);
        } else {
          void handleDeleteBarang(kodeBarang, response);
        }
      });
    });
    return;
  }

  if (request.method === "POST" && pathname === "/api/auth/login") {
    await handleLogin(request, response);
    return;
  }

  if (request.method === "GET" && pathname === "/api/barang") {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin", "pemilik", "kepala_gudang")(
        authRequest,
        response,
        () => {
          void handleBarang(response);
        },
      );
    });
    return;
  }

  if (
    request.method === "GET" &&
    (pathname === "/api/supplier" || supplierMatch)
  ) {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin", "kepala_gudang")(
        authRequest,
        response,
        () => {
          if (supplierMatch) {
            void handleSupplier(decodeURIComponent(supplierMatch[1]), response);
            return;
          }

          void handleSuppliers(response);
        },
      );
    });
    return;
  }

  if (request.method === "GET" && pathname === "/api/users") {
    const authRequest = request as AuthenticatedRequest;
    verifyToken(authRequest, response, () => {
      allowRoles("admin")(authRequest, response, async () => {
        try {
          const users = await listUsers();
          sendJson(response, 200, { users });
        } catch (error) {
          console.error("Failed to query users:", error);
          sendJson(response, 500, { error: "Could not query users yet." });
        }
      });
    });
    return;
  }

  sendJson(response, 404, { error: "Tidak ditemukan" });
}).listen(port, "0.0.0.0", () => {
  console.log(`Server running at http://localhost:${port}`);
});
