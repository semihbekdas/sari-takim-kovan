import { apiRequest } from "./client";

/** Oturumdaki kullanıcı (docs/api-contract.md "Kimlik", `User`). Şifre hiçbir yanıtta yok. */
export interface User {
  id: string;
  email: string;
  display_name: string;
  created_at: string;
}

export interface Credentials {
  email: string;
  password: string;
  /** "Beni hatırla": `false` ise oturum çerezi tarayıcı kapanınca silinir (ADR-008). */
  remember_me: boolean;
}

export interface Registration {
  email: string;
  password: string;
  display_name: string;
}

/** Yeni hesap (US-01). E-posta kayıtlıysa 409, kural ihlalinde 422. */
export function register(registration: Registration): Promise<User> {
  return apiRequest<User>("/auth/register", { method: "POST", body: registration });
}

/** Giriş (AC-02.1). Başarılıysa backend `HttpOnly` oturum çerezini verir; yanlışsa genel 401. */
export function login(credentials: Credentials): Promise<void> {
  return apiRequest<undefined>("/auth/login", { method: "POST", body: credentials });
}

/** Çıkış (AC-02.3): Backend çerezi siler. */
export function logout(): Promise<void> {
  return apiRequest<undefined>("/auth/logout", { method: "POST" });
}

/** Oturumdaki kullanıcı; oturum yoksa 401 (AC-02.4). */
export function getMe(signal?: AbortSignal): Promise<User> {
  return apiRequest<User>("/auth/me", { signal });
}
