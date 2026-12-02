import { useState } from "react";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { dashboardPath } from "../../components/ProtectRoutes";
import { useSplashTransition } from "../../components/SplashTransition";
import { BrandLogo } from "../../components/BrandLogo";

// Pada dev, gunakan proxy Vite agar request tidak tergantung hostname browser
// (localhost vs 127.0.0.1) dan tidak terkena CORS. Production tetap memakai API_URL.
const API_URL = import.meta.env.DEV
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:3000";

export const Login = () => {
  const { active: transitioning, startSplash } = useSplashTransition();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || transitioning) return;
    setError("");

    if (!username.trim() || !password) {
      setError("Username dan password wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      let res;
      try {
        res = await fetch(`${API_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username.trim(), password }),
        });
      } catch (error) {
        console.error("Login fetch gagal:", error);
        setError(
          "Tidak dapat terhubung ke server. Pastikan backend sudah berjalan (pnpm --filter database dev).",
        );
        return;
      }

      let data = {};
      let hasJson = false;
      try {
        data = await res.json();
        hasJson = true;
      } catch {
        // Respons non-JSON ditangani sesuai status HTTP di bawah.
      }

      if (res.status === 401) {
        setError("Username atau password salah.");
        return;
      }

      if (!res.ok) {
        console.error("Login mendapat respons error:", {
          status: res.status,
          statusText: res.statusText,
          body: hasJson ? data : "Respons bukan JSON",
        });

        if ([500, 502, 503, 504].includes(res.status) && !hasJson) {
          setError(
            "Tidak dapat terhubung ke server. Pastikan backend sudah berjalan (pnpm --filter database dev).",
          );
        } else {
          setError("Terjadi kesalahan saat login. Silakan coba lagi.");
        }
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
      startSplash(role);
    } catch (error) {
      console.error("Terjadi error saat memproses login:", error);
      setError("Terjadi kesalahan saat login. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "neu-inset min-h-12 w-full rounded-xl border border-slate-300 px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-600 outline-none focus-visible:ring-2 focus-visible:ring-blue-600";

  return (
    <div className="flex min-h-screen flex-col bg-[#e9edf5] text-slate-900">
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8">
        <header className="mb-5 flex justify-center">
          <BrandLogo size="md" />
        </header>
        <div className="neu-card neu-card-static w-full max-w-md p-6 sm:p-8">
          <div className="mb-8 text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Selamat datang
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">
              Masuk ke akun Anda
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login-username" className="mb-2 block text-sm font-semibold text-slate-700">
                Username
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                autoComplete="username"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="nav-item absolute right-2 top-1/2 -translate-y-1/2 p-2"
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
              disabled={loading || transitioning}
              className="neu-btn-primary w-full px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Memproses..."
                : transitioning
                  ? "Menyiapkan dashboard..."
                  : "Masuk sekarang"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Login;
