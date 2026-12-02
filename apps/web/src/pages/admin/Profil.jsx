import { useCallback, useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { can } from "../../auth/permissions";
import { ROLE_LABELS } from "../../auth/roleLabels";
import { useData } from "../../context/DataProvider";
import { Toast } from "../../components/Toast";

const card = "neu-card p-6";
const staticCard = "neu-card neu-card-static p-6";
const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-[#e9edf5] px-4 py-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-600";
const buttonClass = "neu-btn-primary px-5 py-3 text-sm font-semibold disabled:opacity-60";
export const Profil = () => {
  const { getProfile, updateProfile, changePassword, resetData } = useData();
  const role = localStorage.getItem("role") || "admin";
  const bolehUbah = can(role, "profil", "update");
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ nama: "", username: "" });
  const [passwordForm, setPasswordForm] = useState({
    passwordLama: "",
    passwordBaru: "",
    konfirmasi: "",
  });
  const [toast, setToast] = useState(null);
  const [errorProfil, setErrorProfil] = useState("");
  const [errorPassword, setErrorPassword] = useState("");
  const [loadingProfil, setLoadingProfil] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const tutupToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    let aktif = true;
    getProfile(role)
      .then((data) => {
        if (!aktif) return;
        setProfile(data);
        setForm({ nama: data.nama, username: data.username });
      })
      .catch((err) => {
        console.error("Gagal memuat profil:", err);
        if (aktif) setToast({ type: "error", message: "Profil gagal dimuat." });
      });
    return () => { aktif = false; };
  }, [getProfile, role]);

  const simpanProfil = async (event) => {
    event.preventDefault();
    setErrorProfil("");
    if (!form.nama.trim() || !form.username.trim()) {
      setErrorProfil("Nama dan username wajib diisi.");
      return;
    }
    setLoadingProfil(true);
    try {
      const updated = await updateProfile(role, form);
      setProfile(updated);
      setForm({ nama: updated.nama, username: updated.username });
      setToast({ type: "success", message: "Profil berhasil diperbarui." });
    } catch (err) {
      setErrorProfil(err.message || "Profil gagal diperbarui.");
      setToast({ type: "error", message: err.message || "Profil gagal diperbarui." });
    } finally {
      setLoadingProfil(false);
    }
  };

  const simpanPassword = async (event) => {
    event.preventDefault();
    setErrorPassword("");
    if (!passwordForm.passwordLama || !passwordForm.passwordBaru || !passwordForm.konfirmasi) {
      setErrorPassword("Semua kolom password wajib diisi.");
      return;
    }
    if (passwordForm.passwordBaru.length < 8) {
      setErrorPassword("Password baru minimal 8 karakter.");
      return;
    }
    if (passwordForm.passwordBaru !== passwordForm.konfirmasi) {
      setErrorPassword("Konfirmasi password belum sama.");
      return;
    }

    setLoadingPassword(true);
    try {
      await changePassword(role, passwordForm);
      setPasswordForm({ passwordLama: "", passwordBaru: "", konfirmasi: "" });
      setToast({ type: "success", message: "Password berhasil diperbarui." });
    } catch (err) {
      setErrorPassword(err.message || "Password gagal diperbarui.");
      setToast({ type: "error", message: err.message || "Password gagal diperbarui." });
    } finally {
      setLoadingPassword(false);
    }
  };

  const resetSemuaData = () => {
    if (!window.confirm("Semua perubahan barang, supplier, dan transaksi akan direset. Lanjutkan?")) return;
    const defaultProfile = resetData(role);
    if (defaultProfile) {
      setProfile(defaultProfile);
      setForm({ nama: defaultProfile.nama, username: defaultProfile.username });
    }
    setToast({ type: "success", message: "Data berhasil direset." });
  };

  if (!bolehUbah) {
    return <p className="p-6 text-slate-700">Kamu tidak memiliki akses untuk mengubah profil.</p>;
  }

  if (!profile) {
    return <p className="p-6 text-slate-600" role="status">Memuat profil...</p>;
  }

  return (
    <div className="min-h-full space-y-6 bg-[#e9edf5] p-6">
      <Toast message={toast?.message} type={toast?.type} onClose={tutupToast} />
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Profil</h1>
        <p className="text-sm text-slate-600">Kelola informasi akunmu.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(220px,1fr)_2fr]">
        <section className={`${card} flex flex-col items-center justify-center gap-3 text-center`}>
          <div className="grid h-24 w-24 place-items-center rounded-full bg-blue-100 text-4xl font-extrabold text-blue-700 shadow-[inset_4px_4px_10px_rgba(163,177,198,.5),inset_-4px_-4px_10px_rgba(255,255,255,.9)]">
            {profile.nama.charAt(0).toUpperCase()}
          </div>
          <UserRound aria-hidden="true" className="h-5 w-5 text-blue-700" />
          <h2 className="text-xl font-bold text-slate-900">{profile.nama}</h2>
          <p className="text-sm text-slate-600">{ROLE_LABELS[role] || "Pengguna"}</p>
        </section>

        <section className={staticCard}>
          <h2 className="mb-5 text-lg font-bold text-slate-900">Informasi Profil</h2>
          <form onSubmit={simpanProfil} className="space-y-4">
            <label className="block space-y-2 text-sm font-semibold text-slate-800">Nama
              <input required value={form.nama} onChange={(event) => setForm({ ...form, nama: event.target.value })} className={fieldClass} />
            </label>
            <label className="block space-y-2 text-sm font-semibold text-slate-800">Username
              <input required autoComplete="username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className={fieldClass} />
            </label>
            {errorProfil && <p role="alert" className="text-sm font-semibold text-red-700">{errorProfil}</p>}
            <button type="submit" disabled={loadingProfil} className={buttonClass}>{loadingProfil ? "Menyimpan..." : "Simpan Profil"}</button>
          </form>
        </section>
      </div>

      <section className={staticCard}>
        <h2 className="mb-2 text-lg font-bold text-slate-900">Ganti Password</h2>
        <form onSubmit={simpanPassword} className="grid gap-4 md:grid-cols-3">
          <label className="space-y-2 text-sm font-semibold text-slate-800">Password Lama
            <input required type="password" autoComplete="current-password" value={passwordForm.passwordLama} onChange={(event) => setPasswordForm({ ...passwordForm, passwordLama: event.target.value })} className={fieldClass} />
          </label>
          <label className="space-y-2 text-sm font-semibold text-slate-800">Password Baru
            <input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.passwordBaru} onChange={(event) => setPasswordForm({ ...passwordForm, passwordBaru: event.target.value })} className={fieldClass} />
          </label>
          <label className="space-y-2 text-sm font-semibold text-slate-800">Konfirmasi Password
            <input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.konfirmasi} onChange={(event) => setPasswordForm({ ...passwordForm, konfirmasi: event.target.value })} className={fieldClass} />
          </label>
          {errorPassword && <p role="alert" className="text-sm font-semibold text-red-700 md:col-span-3">{errorPassword}</p>}
          <div className="md:col-span-3"><button type="submit" disabled={loadingPassword} className={buttonClass}>{loadingPassword ? "Menyimpan..." : "Simpan Password"}</button></div>
        </form>
      </section>

      {can(role, "data", "reset") && (
        <section className="flex justify-end border-t border-slate-300 pt-4">
          <button
            type="button"
            onClick={resetSemuaData}
            className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Reset data
          </button>
        </section>
      )}
    </div>
  );
};
