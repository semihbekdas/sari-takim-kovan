import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { login } from "../../api/auth";
import { AuthCard, AuthInput, FormError } from "./AuthCard";
import { toFormErrors } from "./formErrors";
import { REGISTER_PATH, safeReturnPath } from "./session";

/** Giriş ekranı (US-02). Girişten sonra kullanıcı geldiği adrese döner (AC-02.4). */
export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: login,
    onSuccess: async () => {
      queryClient.clear(); // eski 401 hataları silinsin, her şey yeni oturumla yüklensin
      await navigate(safeReturnPath(params.get("donus")), { replace: true });
    },
  });
  const errors = mutation.isError ? toFormErrors(mutation.error) : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutation.mutate({
      email: String(data.get("email")),
      password: String(data.get("password")),
      remember_me: data.get("remember_me") === "on",
    });
  }

  return (
    <AuthCard
      title="Tekrar hoş geldin / Welcome back"
      subtitle="Devam etmek için giriş yap. / Sign in to continue."
      footerText="Hesabın yok mu? / No account?"
      footerLink={{ to: REGISTER_PATH, label: "Kayıt ol / Sign up" }}
    >
      <form className="auth__form" onSubmit={handleSubmit} noValidate>
        <AuthInput
          name="email"
          label="E-posta / Email"
          type="email"
          autoComplete="email"
          error={errors?.fields.email}
        />
        <AuthInput
          name="password"
          label="Şifre / Password"
          type="password"
          autoComplete="current-password"
          error={errors?.fields.password}
        />
        <label className="auth__remember">
          <input type="checkbox" name="remember_me" />
          Beni hatırla / Remember me
        </label>
        <FormError message={errors?.form ?? null} />
        <button type="submit" className="auth__submit" disabled={mutation.isPending}>
          Giriş yap / Sign in
        </button>
      </form>
    </AuthCard>
  );
}
