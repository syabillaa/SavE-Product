import React from "react";
import { UserRound, ShieldCheck, Check } from "lucide-react";

// Sesuai hak akses admin di catatan proyek
const hakAkses = [
  "Mengelola data barang",
  "Mengelola data supplier",
  "Mengelola barang masuk dan keluar",
  "Melihat dashboard dan laporan",
];

const raised = "shadow-[5px_5px_12px_#c3cad8,-5px_-5px_12px_#ffffff]";
const inset = "shadow-[inset_3px_3px_7px_#c3cad8,inset_-3px_-3px_7px_#ffffff]";
const card =
  "rounded-3xl bg-[#e9edf5] p-6 shadow-[8px_8px_20px_#c3cad8,-8px_-8px_20px_#ffffff]";

export const Profil = () => {
  const nama = localStorage.getItem("nama") || "-";
  const role = localStorage.getItem("role") || "-";

  const dataAkun = [
    { label: "Nama", nilai: nama, icon: UserRound },
    { label: "Role", nilai: role, icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen space-y-8 bg-[#e9edf5] p-6">
      {/* Judul */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Profil Admin</h1>
        <p className="text-sm text-slate-600">
          Informasi akun yang sedang login
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Kartu foto huruf */}
        <div
          className={`${card} flex flex-col items-center justify-center gap-3`}
        >
          <div
            className={`flex h-28 w-28 items-center justify-center rounded-full text-4xl font-extrabold text-blue-700 ${raised}`}
          >
            {nama.charAt(0).toUpperCase()}
          </div>
          <h2 className="text-center text-xl font-bold text-slate-900">
            {nama}
          </h2>
          <span className="rounded-full bg-blue-700 px-4 py-1 text-xs font-bold text-white">
            {role}
          </span>
        </div>

        {/* Data akun */}
        <div className={`${card} lg:col-span-2`}>
          <h2 className="mb-5 text-lg font-bold text-slate-900">Data Akun</h2>

          <dl className="space-y-4">
            {dataAkun.map(({ label, nilai, icon: Icon }) => (
              <div
                key={label}
                className={`flex items-center gap-4 rounded-2xl p-4 ${inset}`}
              >
                <Icon className="h-5 w-5 shrink-0 text-blue-700" />
                <div>
                  <dt className="text-xs text-slate-600">{label}</dt>
                  <dd className="font-bold text-slate-900">{nilai}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Hak akses */}
      <div className={card}>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Hak Akses</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {hakAkses.map((item) => (
            <li
              key={item}
              className="flex items-center gap-3 text-sm text-slate-800"
            >
              <Check className="h-4 w-4 shrink-0 text-blue-700" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
