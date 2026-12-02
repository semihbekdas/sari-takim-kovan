import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

import { login, register, type Registration } from "../../api/auth";
import { AuthCard, AuthInput, FormError } from "./AuthCard";
import { toFormErrors } from "./formErrors";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";
import { LOGIN_PATH } from "./session";

/** Kayıt olur ve hemen giriş yapar; kullanıcı ikinci kez şifre yazmak zorunda kalmaz. */
async function registerAndLogin(registration: Registration): Promise<void> {
  await register(registration);
  await login({ email: registration.email, password: registration.password, remember_me: true });
}

/** Kayıt ekranı (US-01). Hatalar ilgili alanın altında gösterilir (AC-01.3). */
export function RegisterPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const mutation = useMutation({
    mutationFn: registerAndLogin,
    onSuccess: async () => {
      queryClient.clear();
      await navigate("/", { replace: true });
    },
  });
  const errors = mutation.isError ? toFormErrors(mutation.error) : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutation.mutate({
      display_name: String(data.get("display_name")),
      email: String(data.get("email")),
      password: String(data.get("password")),
    });
  }

  return (
    <AuthCard
      title="Hesap oluştur / Create account"
      subtitle="Notlarını tutmaya başlamak için kayıt ol. / Sign up to start taking notes."
      footerText="Zaten hesabın var mı? / Already have an account?"
      footerLink={{ to: LOGIN_PATH, label: "Giriş yap / Sign in" }}
    >
      <form className="auth__form" onSubmit={handleSubmit} noValidate>
        <AuthInput
          name="display_name"
          label="Görünen ad / Display name"
          type="text"
          autoComplete="name"
          error={errors?.fields.display_name}
        />
        <AuthInput
          name="email"
          label="E-posta / Email"
          type="email"
          autoComplete="email"
          error={errors?.fields.email}
        />
        <AuthInput
          name="password"
          label="Şifre (en az 8 karakter) / Password (min. 8 characters)"
          type="password"
          autoComplete="new-password"
          error={errors?.fields.password}
          onValueChange={setPassword}
        />
        <PasswordStrengthMeter password={password} />
        <FormError message={errors?.form ?? null} />
        <button type="submit" className="auth__submit" disabled={mutation.isPending}>
          Kayıt ol / Sign up
        </button>
      </form>
    </AuthCard>
  );
}
