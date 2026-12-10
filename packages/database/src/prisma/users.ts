import { db } from "./db.ts";

export { db };

export async function listUsers(limit = 10) {
  const users = await db.orm.public.User.select("id", "nama", "username", "role", "createdAt").limit(limit).all();

  return users.map((user) => ({
    id: String(user.id),
    nama: user.nama,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt?.toISOString() ?? null,
  }));
}

export type StarterUser = Awaited<ReturnType<typeof listUsers>>[number];
