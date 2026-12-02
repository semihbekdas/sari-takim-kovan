import { useState, type ReactNode } from "react";
import { Link } from "react-router";

import { KovanLogo } from "../../components/KovanLogo";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footerText: string;
  footerLink: { to: string; label: string };
}

/** Giriş ve kayıt ekranlarının ortak çerçevesi: ortada bir kutu, altında diğer ekrana bağlantı. */
export function AuthCard({
  title,
  subtitle,
  children,
  footerText,
  footerLink,
}: Readonly<AuthCardProps>) {
  return (
    <main className="auth">
      <section className="auth__card">
        <p className="auth__brand">
          <KovanLogo size={36} />
        </p>
        <h1 className="auth__title">{title}</h1>
        <p className="auth__subtitle">{subtitle}</p>
        {children}
        <p className="auth__footer">
          {footerText} <Link to={footerLink.to}>{footerLink.label}</Link>
        </p>
      </section>
    </main>
  );
}

interface AuthInputProps {
  name: string;
  label: string;
  type: "email" | "password" | "text";
  autoComplete: string;
  error: string | undefined;
  /** Değer her değiştiğinde çağrılır (ör. şifre gücü göstergesi için). */
  onValueChange?: (value: string) => void;
}

/**
 * Etiketli bir form alanı; hata varsa alanın hemen altında gösterilir (AC-01.3).
 * Şifre alanında yazılanı göstermeye yarayan bir düğme vardır.
 */
export function AuthInput({
  name,
  label,
  type,
  autoComplete,
  error,
  onValueChange,
}: Readonly<AuthInputProps>) {
  const [visible, setVisible] = useState(false);
  const errorId = `${name}-hata`;
  const isPassword = type === "password";
  return (
    <div className="auth__field">
      <label htmlFor={name}>{label}</label>
      <div className="auth__input-row">
        <input
          id={name}
          name={name}
          type={isPassword && visible ? "text" : type}
          autoComplete={autoComplete}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : errorId}
          onChange={(event) => onValueChange?.(event.target.value)}
        />
        {isPassword && (
          <button
            type="button"
            className="auth__toggle"
            aria-pressed={visible}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? "Gizle / Hide" : "Göster / Show"}
          </button>
        )}
      </div>
      {error !== undefined && (
        <p id={errorId} className="auth__error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Formun genelindeki hata (ör. yanlış şifre, sunucuya ulaşılamadı). */
export function FormError({ message }: Readonly<{ message: string | null }>) {
  if (message === null) {
    return null;
  }
  return (
    <p role="alert" className="auth__error auth__error--form">
      {message}
    </p>
  );
}
