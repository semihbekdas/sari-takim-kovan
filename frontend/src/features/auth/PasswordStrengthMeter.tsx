import { passwordStrength } from "./passwordStrength";

/** Kayıt ekranında şifrenin altında üç çubuk ve "Zayıf / Orta / Güçlü" yazısı. */
export function PasswordStrengthMeter({ password }: Readonly<{ password: string }>) {
  if (password === "") {
    return null;
  }
  const { level, label } = passwordStrength(password);
  return (
    <div className={`strength strength--${level}`}>
      <div className="strength__bars" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <p className="strength__label" aria-live="polite">
        Şifre gücü / Strength: {label}
      </p>
    </div>
  );
}
