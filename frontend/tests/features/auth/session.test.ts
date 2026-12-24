import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ApiError } from "../../../src/api/client";
import { loginPathFor, ME_KEY, safeReturnPath } from "../../../src/features/auth/session";
import { createQueryClient } from "../../../src/queryClient";

describe("loginPathFor", () => {
  it("carries the current address so the user can come back after login (AC-02.4)", () => {
    expect(loginPathFor("/pages/abc")).toBe("/giris?donus=%2Fpages%2Fabc");
  });

  it("needs no return address for the home page", () => {
    expect(loginPathFor("/")).toBe("/giris");
  });
});

describe("safeReturnPath", () => {
  it.each([
    ["/pages/abc", "/pages/abc"],
    [null, "/"],
    ["", "/"],
    ["https://kotu.com", "/"],
    ["//kotu.com", "/"],
    ["/\\kotu.com", "/"],
    ["/\t/kotu.com", "/"],
    ["/\\/kotu.com", "/"],
    ["kotu.com", "/"],
    // `new URL("//")` hata fırlatıyordu; giriş başarılı olsa da "Beklenmeyen hata" çıkıyordu (#103, Ö4).
    ["//", "/"],
    ["///", "/"],
    // `new URL` noktalı parçayı silip yolu "//kotu.com" yapıyordu; giriş ekranında "Beklenmeyen hata" çıkıyordu (#106).
    ["/.//kotu.com", "/"],
    ["/..//kotu.com", "/"],
    ["/pages/abc?x=1#bolum", "/pages/abc?x=1#bolum"],
    ["/kayit", "/"],
    ["/giris", "/"],
  ])("turns %s into %s", (value, expected) => {
    expect(safeReturnPath(value)).toBe(expected);
  });
});

describe("safeReturnPath in browsers without URL.parse", () => {
  // Chrome ve Firefox 126'dan, Safari 18'den eski tarayıcılarda `URL.parse` yok (#106).
  beforeEach(() => {
    Object.defineProperty(URL, "parse", { value: undefined, configurable: true });
  });

  afterEach(() => {
    Reflect.deleteProperty(URL, "parse");
  });

  it.each([
    ["/pages/abc?x=1#bolum", "/pages/abc?x=1#bolum"],
    ["//kotu.com", "/"],
    ["//", "/"],
  ])("turns %s into %s", (value, expected) => {
    expect(safeReturnPath(value)).toBe(expected);
  });
});

describe("createQueryClient", () => {
  it("re-checks the session when any request gets 401 (AC-02.4)", async () => {
    const client = createQueryClient();
    client.setQueryData(ME_KEY, { id: "u1" });

    await client
      .fetchQuery({
        queryKey: ["pages", "tree"],
        queryFn: () => Promise.reject(new ApiError(401, "UNAUTHENTICATED", "Giriş yapmalısınız.")),
      })
      .catch(() => undefined);

    expect(client.getQueryState(ME_KEY)?.isInvalidated).toBe(true);
  });

  it("leaves the session alone for other errors", async () => {
    const client = createQueryClient();
    client.setQueryData(ME_KEY, { id: "u1" });

    await client
      .fetchQuery({
        queryKey: ["pages", "x"],
        queryFn: () => Promise.reject(new ApiError(404, "NOT_FOUND", "Kaynak bulunamadı.")),
      })
      .catch(() => undefined);

    expect(client.getQueryState(ME_KEY)?.isInvalidated).toBe(false);
  });
});
