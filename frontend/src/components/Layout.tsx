import { NavLink, Outlet } from "react-router";

import { LogoutButton } from "../features/auth/LogoutButton";
import { PageTree } from "../features/pages/PageTree";
import { BackendStatus } from "./BackendStatus";
import { KovanLogo } from "./KovanLogo";

/**
 * Ana yerleşim: solda menü (arama, Sayfalarına Sor, sayfa ağacı), sağda içerik. Her ekran
 * `<Outlet />` içine çizilir.
 */
export function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar" aria-label="Sol menü">
        <NavLink to="/" className="sidebar__brand" aria-label="Kovan ana sayfa">
          <KovanLogo size={22} />
        </NavLink>
        <NavLink to="/search" className="sidebar__link">
          Ara
        </NavLink>
        <NavLink to="/chat" className="sidebar__link">
          Sayfalarına Sor
        </NavLink>
        <PageTree />
        <BackendStatus />
        <LogoutButton />
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
