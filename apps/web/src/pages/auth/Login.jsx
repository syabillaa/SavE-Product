import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { dashboardPath } from "../../components/ProtectRoutes";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const Logo = () => (
  <div className="flex items-center gap-2">
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="white"
      aria-hidden="true"
    >
      <rect x="0" y="3" width="3" height="12" rx="1" />
      <rect x="7" y="0" width="3" height="18" rx="1" />
      <rect x="14" y="5" width="3" height="8" rx="1" />
    </svg>
    <span className="text-lg font-semibold tracking-tight text-white">
      SavE Product
    </span>
  </div>
);

const BackgroundLines = () => (
  <svg
    className="pointer-events-none absolute inset-0 h-full w-full"
    viewBox="0 0 1000 600"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <polygon points="620,0 1000,0 1000,330" fill="white" opacity="0.02" />
    <polygon points="0,250 0,600 430,600" fill="white" opacity="0.02" />

    <g stroke="white" strokeWidth="1" opacity="0.14">
      <line x1="620" y1="50" x2="1000" y2="300" />
      <line x1="720" y1="40" x2="1000" y2="215" />
      <line x1="800" y1="0" x2="1000" y2="125" />
    </g>

    <g stroke="white" strokeWidth="1" opacity="0.14">
      <line x1="0" y1="270" x2="480" y2="600" />
      <line x1="0" y1="330" x2="340" y2="600" />
      <line x1="0" y1="400" x2="220" y2="600" />
    </g>
  </svg>
);

export const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Username dan password wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setError("Username atau password salah");
        return;
      }

      if (!res.ok) {
        setError(data.message || data.error || "Gagal masuk. Coba lagi.");
        return;
      }

      const role = data.user?.role;
      if (!data.token || !data.user?.nama || !dashboardPath[role]) {
        setError("Respons server tidak dikenali. Hubungi pengembang.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", role);
      localStorage.setItem("nama", data.user.nama);
      navigate(dashboardPath[role], { replace: true });
    } catch {
      setError("Server tidak dapat dihubungi");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-md border border-[#2f3036] bg-[#1f2024] px-3 py-3 text-sm text-gray-200 placeholder-gray-500 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500";

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#131417] text-white">
      <BackgroundLines />

      <header className="relative z-10 flex justify-center pt-8">
        <Logo />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-md border border-[#2a2b30] bg-[#1b1c20] px-8 py-8 shadow-2xl">
          <div className="mb-8 text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Selamat datang kembali
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-white">
              Masuk ke akun Anda
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-200">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                autoComplete="username"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-200">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-gray-300"
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-blue-500 py-3 text-sm font-medium text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Memproses..." : "Masuk sekarang"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Login;
