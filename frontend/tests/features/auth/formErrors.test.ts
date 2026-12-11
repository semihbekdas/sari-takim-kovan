import { describe, expect, it } from "vitest";

import { ApiError, NETWORK_ERROR } from "../../../src/api/client";
import { toFormErrors } from "../../../src/features/auth/formErrors";

describe("toFormErrors", () => {
  it("puts a short password (R-02) under the password field (AC-01.3)", () => {
    const error = new ApiError(422, "PASSWORD_TOO_SHORT", "Şifre en az 8 karakter olmalı.", {
      rule: "R-02",
    });

    expect(toFormErrors(error)).toEqual({
      form: null,
      fields: { password: "Şifre en az 8 karakter olmalı." },
    });
  });

  it("puts an invalid email (R-01) under the email field (AC-01.3)", () => {
    const error = new ApiError(422, "EMAIL_INVALID", "E-posta adresi geçerli değil.", {
      rule: "R-01",
    });

    expect(toFormErrors(error).fields).toEqual({ email: "E-posta adresi geçerli değil." });
  });

  it("puts an already registered email (409) under the email field (AC-01.2)", () => {
    const error = new ApiError(409, "EMAIL_TAKEN", "Bu e-posta zaten kayıtlı.");

    expect(toFormErrors(error).fields).toEqual({ email: "Bu e-posta zaten kayıtlı." });
  });

  it("maps validation details to their fields", () => {
    const error = new ApiError(422, "VALIDATION_ERROR", "İstek doğrulanamadı.", {
      details: [{ field: "body.display_name", message: "Çok kısa." }],
    });

    expect(toFormErrors(error)).toEqual({ form: null, fields: { display_name: "Çok kısa." } });
  });

  it("shows the generic 401 for the whole form, not for a field (AC-02.2)", () => {
    const error = new ApiError(401, "INVALID_CREDENTIALS", "E-posta veya şifre hatalı.");

    expect(toFormErrors(error)).toEqual({ form: "E-posta veya şifre hatalı.", fields: {} });
  });

  it("explains when the server cannot be reached", () => {
    const error = new ApiError(0, NETWORK_ERROR, "Sunucuya ulaşılamadı.");

    expect(toFormErrors(error).form).toBe("Sunucuya ulaşılamadı.");
  });

  it("shows a generic message for an error that is not from the API", () => {
    expect(toFormErrors(new TypeError("x is undefined"))).toEqual({
      form: "Beklenmeyen bir hata oluştu.",
      fields: {},
    });
  });
});
