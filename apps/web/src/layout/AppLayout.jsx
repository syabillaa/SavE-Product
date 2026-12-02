import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { SidebarAdmin } from "../components/SidebarAdmin";
import { HeaderAdmin } from "../components/HeaderAdmin";

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="flex h-dvh overflow-hidden bg-[#e9edf5]">
      {drawerOpen && (
        <button
          aria-label="Tutup menu"
          className="fixed inset-0 z-30 bg-slate-900/40 md:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <SidebarAdmin
        drawerOpen={drawerOpen}
        onNavigate={() => setDrawerOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <HeaderAdmin onOpenMenu={() => setDrawerOpen(true)} />
        <main
          key={pathname}
          className="page-enter min-h-0 flex-1 overflow-y-auto p-4 md:p-6"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
