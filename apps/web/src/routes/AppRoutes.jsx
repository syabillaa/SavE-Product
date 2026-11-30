import { Navigate, Route, Routes } from "react-router-dom";



import AdminRoutes from "./AdminRoutes";
import AdminLayout from "../layout/AdminLayout";

const AppRoutes = () => {
  return (



    // admin
    <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminRoute />} />
        <Route path="*" element={<AdminRoutes />} />
      </Route>
    </Route>
  );
};

export default AppRoutes;
