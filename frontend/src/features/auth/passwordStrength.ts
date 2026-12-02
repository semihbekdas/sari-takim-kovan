/** R-02: Şifre en az 8 karakter (backend'deki `MIN_PASSWORD_LENGTH` ile aynı). */
export const MIN_PASSWORD_LENGTH = 8;

export interface PasswordStrength {
  /** 0: çok kısa, 1: zayıf, 2: orta, 3: güçlü */
  level: 0 | 1 | 2 | 3;
  label: string;
}

const LABELS = ["Çok kısa / Too short", "Zayıf / Weak", "Orta / Medium", "Güçlü / Strong"] as const;

/**
 * Şifre gücünü kabaca tahmin eder; yalnızca kullanıcıya ipucudur. Asıl kural backend'dedir
 * (R-02: en az 8 karakter). Puan: 12+ karakter, büyük ve küçük harf, rakam, sembol.
 */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { level: 0, label: LABELS[0] };
  }
  const checks = [
    password.length >= 12,
    /\p{Ll}/u.test(password) && /\p{Lu}/u.test(password),
    /\d/.test(password),
    /[^\p{L}\d]/u.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const level = score <= 1 ? 1 : score === 2 ? 2 : 3;
  return { level, label: LABELS[level] };
}
