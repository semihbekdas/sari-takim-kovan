import { Navigate, Outlet, useLocation } from "react-router";

import { isUnauthorized, loginPathFor, useCurrentUser } from "./session";

/**
 * Oturum gerektiren ekranların kapısı. Oturum yoksa ya da düştüyse (401) giriş ekranına
 * yönlendirir ve geldiği adresi `donus` ile taşır (AC-02.4).
 */
export function RequireAuth() {
  const me = useCurrentUser();
  const location = useLocation();

  if (isUnauthorized(me.error)) {
    return <Navigate to={loginPathFor(location.pathname + location.search)} replace />;
  }
  if (me.data !== undefined) {
    return <Outlet />;
  }
  if (me.isPending) {
    return <p className="auth-status">Yükleniyor…</p>;
  }
  return <p className="auth-status">Sunucuya ulaşılamadı. Sayfayı yenileyip tekrar dene.</p>;
}
