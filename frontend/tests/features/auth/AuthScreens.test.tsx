import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMe, login, logout, register } from "../../../src/api/auth";
import { ApiError } from "../../../src/api/client";
import { getHealth } from "../../../src/api/health";
import { getPageTree } from "../../../src/api/pages";
import { renderApp, TEST_USER } from "../renderApp";

vi.mock("../../../src/api/auth");
vi.mock("../../../src/api/health");
vi.mock("../../../src/api/pages");

const UNAUTHORIZED = new ApiError(401, "UNAUTHENTICATED", "Bu işlem için giriş yapmalısınız.");

function mockMenu() {
  vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
  vi.mocked(getPageTree).mockResolvedValue([]);
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("login screen", () => {
  it("sends the user to login when there is no session, then back after login (AC-02.4)", async () => {
    mockMenu();
    vi.mocked(getMe).mockRejectedValueOnce(UNAUTHORIZED).mockResolvedValue(TEST_USER);
    vi.mocked(login).mockResolvedValue(undefined);
    const router = renderApp("/pages/abc", null);

    expect(
      await screen.findByRole("heading", { name: "Tekrar hoş geldin / Welcome back" }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe("?donus=%2Fpages%2Fabc");

    await userEvent.type(screen.getByLabelText("E-posta / Email"), "ozlem@ornek.com");
    await userEvent.type(screen.getByLabelText("Şifre / Password"), "gizli-sifre");
    await userEvent.click(screen.getByRole("button", { name: "Giriş yap / Sign in" }));

    expect(vi.mocked(login).mock.calls[0]?.[0]).toEqual({
      email: "ozlem@ornek.com",
      password: "gizli-sifre",
      remember_me: false,
    });
    expect(await screen.findByText("Özlem")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/pages/abc");
  });

  it("shows the generic message for wrong credentials (AC-02.2)", async () => {
    vi.mocked(login).mockRejectedValue(
      new ApiError(401, "INVALID_CREDENTIALS", "E-posta veya şifre hatalı."),
    );
    renderApp("/giris", null);

    await userEvent.type(screen.getByLabelText("E-posta / Email"), "ozlem@ornek.com");
    await userEvent.type(screen.getByLabelText("Şifre / Password"), "yanlis-sifre");
    await userEvent.click(screen.getByRole("button", { name: "Giriş yap / Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("E-posta veya şifre hatalı.");
  });

  it("links to the register screen", () => {
    renderApp("/giris", null);

    expect(screen.getByRole("link", { name: "Kayıt ol / Sign up" })).toHaveAttribute(
      "href",
      "/kayit",
    );
  });

  it("sends remember me when the box is ticked", async () => {
    vi.mocked(login).mockReturnValue(new Promise(() => undefined));
    renderApp("/giris", null);

    await userEvent.type(screen.getByLabelText("E-posta / Email"), "ozlem@ornek.com");
    await userEvent.type(screen.getByLabelText("Şifre / Password"), "gizli-sifre");
    await userEvent.click(screen.getByLabelText("Beni hatırla / Remember me"));
    await userEvent.click(screen.getByRole("button", { name: "Giriş yap / Sign in" }));

    expect(vi.mocked(login).mock.calls[0]?.[0]).toMatchObject({ remember_me: true });
  });

  it("shows the Kovan logo", () => {
    renderApp("/giris", null);

    expect(screen.getByText("Kovan")).toBeInTheDocument();
  });

  it("can show and hide the typed password", async () => {
    renderApp("/giris", null);
    const password = screen.getByLabelText("Şifre / Password");

    await userEvent.click(screen.getByRole("button", { name: "Göster / Show" }));

    expect(password).toHaveAttribute("type", "text");

    await userEvent.click(screen.getByRole("button", { name: "Gizle / Hide" }));

    expect(password).toHaveAttribute("type", "password");
  });
});

describe("register screen", () => {
  async function fillRegisterForm(password: string) {
    await userEvent.type(screen.getByLabelText("Görünen ad / Display name"), "Özlem");
    await userEvent.type(screen.getByLabelText("E-posta / Email"), "ozlem@ornek.com");
    await userEvent.type(screen.getByLabelText(/^Şifre/), password);
    await userEvent.click(screen.getByRole("button", { name: "Kayıt ol / Sign up" }));
  }

  it("shows a short password error under the password field (AC-01.3)", async () => {
    vi.mocked(register).mockRejectedValue(
      new ApiError(422, "PASSWORD_TOO_SHORT", "Şifre en az 8 karakter olmalı.", { rule: "R-02" }),
    );
    renderApp("/kayit", null);

    await fillRegisterForm("kisa");

    const password = screen.getByLabelText(/^Şifre/);
    expect(password).toHaveAttribute("aria-invalid", "true");
    expect(password).toHaveAccessibleDescription("Şifre en az 8 karakter olmalı.");
    expect(login).not.toHaveBeenCalled();
  });

  it("shows how strong the typed password is", async () => {
    renderApp("/kayit", null);
    const password = screen.getByLabelText(/^Şifre/);

    await userEvent.type(password, "kisa");
    expect(screen.getByText("Şifre gücü / Strength: Çok kısa / Too short")).toBeInTheDocument();

    await userEvent.type(password, "-Sifre-2026");
    expect(screen.getByText("Şifre gücü / Strength: Güçlü / Strong")).toBeInTheDocument();
  });

  it("shows an already registered email under the email field (AC-01.2)", async () => {
    vi.mocked(register).mockRejectedValue(
      new ApiError(409, "EMAIL_TAKEN", "Bu e-posta zaten kayıtlı."),
    );
    renderApp("/kayit", null);

    await fillRegisterForm("uzun-bir-sifre");

    expect(screen.getByLabelText("E-posta / Email")).toHaveAccessibleDescription(
      "Bu e-posta zaten kayıtlı.",
    );
  });

  it("logs the new user in and opens the home page (AC-01.1)", async () => {
    mockMenu();
    vi.mocked(register).mockResolvedValue(TEST_USER);
    vi.mocked(login).mockResolvedValue(undefined);
    vi.mocked(getMe).mockResolvedValue(TEST_USER);
    const router = renderApp("/kayit", null);

    await fillRegisterForm("uzun-bir-sifre");

    expect(await screen.findByText("Özlem")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    expect(vi.mocked(login).mock.calls[0]?.[0]).toEqual({
      email: "ozlem@ornek.com",
      password: "uzun-bir-sifre",
      remember_me: true,
    });
  });
});

describe("logout", () => {
  it("signs out and goes to the login screen (AC-02.3)", async () => {
    mockMenu();
    vi.mocked(logout).mockResolvedValue(undefined);
    const router = renderApp("/");

    await userEvent.click(screen.getByRole("button", { name: "Çıkış yap / Sign out" }));

    expect(logout).toHaveBeenCalledOnce();
    expect(
      await screen.findByRole("heading", { name: "Tekrar hoş geldin / Welcome back" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/giris");
  });

  it("tells the user when signing out fails", async () => {
    mockMenu();
    vi.mocked(logout).mockRejectedValue(new ApiError(500, "INTERNAL_ERROR", "Hata."));
    renderApp("/");

    await userEvent.click(screen.getByRole("button", { name: "Çıkış yap / Sign out" }));

    expect(await screen.findByText("Çıkış yapılamadı.")).toBeInTheDocument();
  });
});
