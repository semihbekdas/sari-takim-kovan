import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

import { login, register, type Registration } from "../../api/auth";
import { AuthCard, AuthInput, FormError } from "./AuthCard";
import { toFormErrors } from "./formErrors";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";
import { LOGIN_PATH } from "./session";

/** Kayıt ekranı (US-01). Hatalar ilgili alanın altında gösterilir (AC-01.3). */
export function RegisterPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  // Kayıt olup girişte düşersek tekrar denemede yalnızca giriş yapılır; yoksa "zaten kayıtlı" çıkar (F11).
  const registeredEmail = useRef<string | null>(null);

  /** Kayıt olur ve hemen giriş yapar; kullanıcı ikinci kez şifre yazmak zorunda kalmaz. */
  async function registerAndLogin(registration: Registration): Promise<void> {
    if (registeredEmail.current !== registration.email) {
      await register(registration);
      registeredEmail.current = registration.email;
    }
    await login({ email: registration.email, password: registration.password, remember_me: true });
  }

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
      title="Hesap oluştur"
      subtitle="Notlarını tutmaya başlamak için kayıt ol."
      footerText="Zaten hesabın var mı?"
      footerLink={{ to: LOGIN_PATH, label: "Giriş yap" }}
    >
      <form className="auth__form" onSubmit={handleSubmit} noValidate>
        <AuthInput
          name="display_name"
          label="Görünen ad (en az 2 karakter)"
          type="text"
          autoComplete="name"
          error={errors?.fields.display_name}
        />
        <AuthInput
          name="email"
          label="E-posta"
          type="email"
          autoComplete="email"
          error={errors?.fields.email}
        />
        <AuthInput
          name="password"
          label="Şifre (en az 8 karakter)"
          type="password"
          autoComplete="new-password"
          error={errors?.fields.password}
          onValueChange={setPassword}
        />
        <PasswordStrengthMeter password={password} />
        <FormError message={errors?.form ?? null} />
        <button type="submit" className="auth__submit" disabled={mutation.isPending}>
          Kayıt ol
        </button>
      </form>
    </AuthCard>
  );
}
