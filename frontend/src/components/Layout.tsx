import { NavLink, Outlet } from "react-router";

import { PageTree } from "../features/pages/PageTree";
import { BackendStatus } from "./BackendStatus";

/**
 * Ana yerleşim: solda menü (arama, Sayfalarına Sor, sayfa ağacı), sağda içerik. Her ekran
 * `<Outlet />` içine çizilir.
 */
export function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar" aria-label="Sol menü">
        <NavLink to="/" className="sidebar__brand">
          Kovan
        </NavLink>
        <NavLink to="/search" className="sidebar__link">
          Ara
        </NavLink>
        <NavLink to="/chat" className="sidebar__link">
          Sayfalarına Sor
        </NavLink>
        <PageTree />
        <BackendStatus />
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
