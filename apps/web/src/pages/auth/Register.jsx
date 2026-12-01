import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Store, Eye, EyeOff, AlertCircle } from "lucide-react";

const dummyUsernames = ["admin", "pemilik", "gudang"];

export const Register = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nama: "",
    username: "",
    password: "",
    konfirmasi: "",
    role: "admin",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const nama = form.nama.trim();
    const username = form.username.trim().toLowerCase();

    if (!nama || !username || !form.password || !form.konfirmasi) {
      setError("Semua kolom wajib diisi.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }

    if (form.password !== form.konfirmasi) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    let users = [];
    try {
      users = JSON.parse(localStorage.getItem("users")) || [];
    } catch {
      users = [];
    }

    if (
      dummyUsernames.includes(username) ||
      users.some((u) => u.username === username)
    ) {
      setError("Username sudah dipakai.");
      return;
    }

    users.push({ nama, username, password: form.password, role: form.role });
    localStorage.setItem("users", JSON.stringify(users));

    navigate("/login", { state: { registered: true } });
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-8">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 rounded-full bg-indigo-50 p-3">
            <Store className="h-8 w-8 text-indigo-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-800">Buat Akun</h1>
          <p className="text-sm text-gray-500">
            Daftar untuk memakai Stok Printing
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Nama Lengkap
            </label>
            <input
              type="text"
              name="nama"
              value={form.nama}
              onChange={handleChange}
              placeholder="Masukkan nama lengkap"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Username
            </label>
            <input
              type="text"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Masukkan username"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Role
            </label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="admin">Admin</option>
              <option value="pemilik">Pemilik</option>
              <option value="kepala_gudang">Kepala Gudang</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimal 6 karakter"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Konfirmasi Password
            </label>
            <input
              type={showPassword ? "text" : "password"}
              name="konfirmasi"
              value={form.konfirmasi}
              onChange={handleChange}
              placeholder="Ulangi password"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
          >
            Daftar
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-500">
          Sudah punya akun?{" "}
          <Link
            to="/login"
            className="font-medium text-indigo-600 hover:underline"
          >
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
};
