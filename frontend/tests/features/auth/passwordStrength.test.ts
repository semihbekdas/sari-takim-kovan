import { describe, expect, it } from "vitest";

import { passwordStrength } from "../../../src/features/auth/passwordStrength";

describe("passwordStrength", () => {
  it.each([
    ["kisa", 0],
    ["kucukharf", 1],
    ["kucukharf1", 1],
    ["Kucukharf1", 2],
    ["Kucukharf1!", 3],
    ["Çok-uzun-bir-şifre-2026", 3],
    ["ÇİĞDEMçiğdem", 2],
  ])("rates %s as level %i", (password, level) => {
    expect(passwordStrength(password).level).toBe(level);
  });

  it("starts from 8 characters like the backend rule R-02", () => {
    expect(passwordStrength("1234567").label).toBe("Çok kısa / Too short");
    expect(passwordStrength("12345678").label).toBe("Zayıf / Weak");
  });
});
