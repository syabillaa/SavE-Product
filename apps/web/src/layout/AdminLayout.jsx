import React from "react";
import { Outlet } from "react-router-dom";
import { SidebarAdmin } from "../components/SidebarAdmin";
import { HeaderAdmin } from "../components/HeaderAdmin";

export const AdminLayout = () => {
  return (
    <div className="flex h-screen bg-gray-50">
      <SidebarAdmin />
      <div className="flex flex-1 flex-col overflow-hidden">
        <HeaderAdmin />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
