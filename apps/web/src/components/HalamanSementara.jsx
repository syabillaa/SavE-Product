import React from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";

export const HalamanSementara = ({ title, peran }) => {
  const navigate = useNavigate();
  const nama = localStorage.getItem("nama") || peran;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("nama");
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
        <p className="mt-2 text-sm text-gray-600">
          Halo, <span className="font-medium">{nama}</span> ({peran}).
        </p>
        <p className="mt-1 text-sm text-gray-500">Halaman ini belum dibuat.</p>
        <button
          onClick={handleLogout}
          className="mx-auto mt-5 flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </div>
  );
};

export default HalamanSementara;
