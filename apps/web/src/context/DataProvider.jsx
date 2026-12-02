import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import {
  dummyBarang,
  dummyBarangKeluar,
  dummyBarangMasuk,
  dummyProfiles,
  dummySuppliers,
} from "../data/dummy";
import {
  createBarang,
  deleteBarang,
  listBarang,
  updateBarang,
} from "../services/barang";
import {
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier,
} from "../services/supplier";
import {
  changePassword,
  getProfile,
  updateProfile,
} from "../services/profile";
import { catatBarangKeluar, catatBarangMasuk } from "../services/transaksi";
import { assertCanCurrentUser } from "../auth/permissions";

const STORAGE_KEY = "save-product-dummy-v2";
const DataContext = createContext(null);
const initialData = {
  barang: dummyBarang,
  suppliers: dummySuppliers,
  barangMasuk: dummyBarangMasuk,
  barangKeluar: dummyBarangKeluar,
  profiles: dummyProfiles,
};

function readInitialData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.barang)) {
      const role = localStorage.getItem("role");
      const nama = localStorage.getItem("nama");
      const profiles = Array.isArray(saved.profiles)
        ? saved.profiles
        : dummyProfiles.map((profile) =>
            profile.role === role && nama ? { ...profile, nama } : profile,
          );
      return {
        barang: saved.barang,
        suppliers: Array.isArray(saved.suppliers)
          ? saved.suppliers
          : dummySuppliers,
        barangMasuk: Array.isArray(saved.barangMasuk)
          ? saved.barangMasuk
          : dummyBarangMasuk,
        barangKeluar: Array.isArray(saved.barangKeluar)
          ? saved.barangKeluar
          : dummyBarangKeluar,
        profiles,
      };
    }
  } catch {
    // Gunakan seluruh DATA CONTOH jika localStorage tidak valid.
  }
  return initialData;
}

function reducer(state, action) {
  switch (action.type) {
    case "barang/set":
      return { ...state, barang: action.payload };
    case "barang/reset":
      return { ...state, barang: dummyBarang };
    case "barang/create":
      return { ...state, barang: [...state.barang, action.payload] };
    case "barang/update":
      return {
        ...state,
        barang: state.barang.map((item) =>
          item.kodeBarang === action.payload.kodeBarang
            ? action.payload
            : item,
        ),
      };
    case "barang/delete":
      return {
        ...state,
        barang: state.barang.filter(
          (item) => item.kodeBarang !== action.payload,
        ),
      };
    case "supplier/create":
      return { ...state, suppliers: [...state.suppliers, action.payload] };
    case "supplier/update":
      return {
        ...state,
        suppliers: state.suppliers.map((item) =>
          item.kodeSupplier === action.payload.kodeSupplier
            ? action.payload
            : item,
        ),
      };
    case "supplier/delete":
      return {
        ...state,
        suppliers: state.suppliers.filter(
          (item) => item.kodeSupplier !== action.payload,
        ),
      };
    case "transaksi/masuk": {
      const transaksi = action.payload;
      return {
        ...state,
        barang: state.barang.map((item) =>
          item.kodeBarang === transaksi.kodeBarang
            ? { ...item, stok: item.stok + transaksi.jumlah }
            : item,
        ),
        barangMasuk: [transaksi, ...state.barangMasuk],
      };
    }
    case "transaksi/keluar": {
      const transaksi = action.payload;
      return {
        ...state,
        barang: state.barang.map((item) =>
          item.kodeBarang === transaksi.kodeBarang
            ? { ...item, stok: item.stok - transaksi.jumlah }
            : item,
        ),
        barangKeluar: [transaksi, ...state.barangKeluar],
      };
    }
    case "profile/update":
      return {
        ...state,
        profiles: state.profiles.map((item) =>
          item.role === action.payload.role ? action.payload : item,
        ),
      };
    case "data/reset":
      return initialData;
    default:
      return state;
  }
}

export function DataProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, readInitialData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Aplikasi tetap dapat dipakai jika penyimpanan browser penuh/nonaktif.
    }
  }, [state]);

  const value = useMemo(
    () => ({
      ...state,
      dispatch,
      listBarang: () => listBarang({ state }),
      createBarang: (input) => createBarang(input, { state, dispatch }),
      updateBarang: (kode, input) =>
        updateBarang(kode, input, { state, dispatch }),
      deleteBarang: (kode) => deleteBarang(kode, { state, dispatch }),
      listSuppliers: () => listSuppliers({ state }),
      createSupplier: (input) => createSupplier(input, { state, dispatch }),
      updateSupplier: (kode, input) =>
        updateSupplier(kode, input, { state, dispatch }),
      deleteSupplier: (kode) => deleteSupplier(kode, { state, dispatch }),
      getProfile: (role) => getProfile(role, { state }),
      updateProfile: (role, input) =>
        updateProfile(role, input, { state, dispatch }),
      changePassword: (role, input) =>
        changePassword(role, input, { state, dispatch }),
      resetData: (role) => {
        const activeRole = assertCanCurrentUser("data", "reset");
        if (activeRole !== role) throw new Error("Anda tidak punya izin untuk aksi ini");
        dispatch({ type: "data/reset" });
        const profile = dummyProfiles.find((item) => item.role === role);
        if (profile) localStorage.setItem("nama", profile.nama);
        return profile;
      },
      catatBarangMasuk: (input) => catatBarangMasuk(input, { state, dispatch }),
      catatBarangKeluar: (input) => catatBarangKeluar(input, { state, dispatch }),
    }),
    [state, dispatch],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const value = useContext(DataContext);
  if (!value) throw new Error("useData harus dipakai di dalam DataProvider.");
  return value;
}
