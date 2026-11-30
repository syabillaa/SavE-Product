import { Routes, Route, Navigate } from "react-router-dom";

const AdminRoutes = () => {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="dashboard" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
};

export default AdminRoutes;
