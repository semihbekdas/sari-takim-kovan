import { useQuery, type QueryClient, type QueryKey } from "@tanstack/react-query";

import { getMe } from "../../api/auth";
import { ApiError } from "../../api/client";

export const ME_KEY = ["auth", "me"] as const;

/** Giriş ekranının adresi; `donus` parametresi girişten sonra dönülecek yeri taşır. */
export const LOGIN_PATH = "/giris";
export const REGISTER_PATH = "/kayit";

/**
 * Oturumdaki kullanıcı. Uygulama açılınca bir kez sorulur; oturumun düştüğü
 * `invalidateSessionOn401` ile anlaşılır ve o zaman yeniden sorulur.
 */
export function useCurrentUser() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: ({ signal }) => getMe(signal),
    staleTime: Infinity,
  });
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/**
 * Herhangi bir istek 401 alırsa (ör. oturum süresi doldu) kullanıcı bilgisi yeniden sorulur;
 * o da 401 alınca `RequireAuth` giriş ekranına yönlendirir (AC-02.4).
 */
export function invalidateSessionOn401(
  client: QueryClient,
  error: unknown,
  queryKey?: QueryKey,
): void {
  if (!isUnauthorized(error) || queryKey?.[0] === ME_KEY[0]) {
    return;
  }
  void client.invalidateQueries({ queryKey: ME_KEY });
}

/** Giriş ekranının adresi; kullanıcı girişten sonra `from` adresine döner. */
export function loginPathFor(from: string): string {
  return from === "/" ? LOGIN_PATH : `${LOGIN_PATH}?donus=${encodeURIComponent(from)}`;
}

/**
 * `donus` parametresini güvenli bir uygulama içi adrese çevirir. Adres tarayıcının
 * okuduğu gibi çözülür; başka siteye giden (`//kotu.com`, `/\kotu.com`, `https://…`),
 * göreli veya boş değerler ana sayfaya düşer (açık yönlendirme olmasın).
 */
export function safeReturnPath(value: string | null): string {
  if (value === null || !value.startsWith("/")) {
    return "/";
  }
  const origin = window.location.origin;
  // "//" gibi çözülemeyen adreslerde `new URL` hata fırlatır; ana sayfaya düşülür (#103, Ö4).
  // `URL.parse` kullanılmadı: Chrome ve Firefox 126'dan, Safari 18'den eski tarayıcılarda yok (#106).
  let url: URL;
  try {
    url = new URL(value, origin);
  } catch {
    return "/";
  }
  // "/.//kotu.com" gibi adreslerde nokta silinince yol "//" ile başlıyor; tarayıcı bunu
  // başka site sayar, React Router da reddeder ("Beklenmeyen bir hata"). Ana sayfaya düşülür (#106).
  if (url.origin !== origin || url.pathname.startsWith("//")) {
    return "/";
  }
  if (url.pathname === LOGIN_PATH || url.pathname === REGISTER_PATH) {
    return "/";
  }
  return url.pathname + url.search + url.hash;
}
