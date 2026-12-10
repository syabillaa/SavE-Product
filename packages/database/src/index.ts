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

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

class PayloadTooLargeError extends Error {}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  let body = "";
  let size = 0;

  for await (const chunk of request) {
    const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
    size += Buffer.byteLength(text, "utf8");
    if (size > maxLoginBodyBytes) {
      request.resume();
      throw new PayloadTooLargeError();
    }
    body += text;
  }

  return JSON.parse(body);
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

  const supplierMatch = /^\/api\/supplier\/([^/]+)$/.exec(pathname);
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
