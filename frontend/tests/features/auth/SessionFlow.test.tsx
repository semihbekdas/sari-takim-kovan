import { QueryClient } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMe, login, logout, type User } from "../../../src/api/auth";
import { ApiError } from "../../../src/api/client";
import { getHealth } from "../../../src/api/health";
import { getPage, getPageTree } from "../../../src/api/pages";
import { PAGE_TREE_KEY } from "../../../src/features/pages/groupPages";
import { createQueryClient } from "../../../src/queryClient";
import { renderApp, TEST_USER } from "../renderApp";

vi.mock("../../../src/api/auth");
vi.mock("../../../src/api/health");
vi.mock("../../../src/api/pages");

const UNAUTHORIZED = new ApiError(401, "UNAUTHENTICATED", "Bu işlem için giriş yapmalısınız.");
const OTHER_USER: User = { ...TEST_USER, id: "u2", email: "umut@ornek.com", display_name: "Umut" };
const SECRET_PAGE = {
  id: "a1",
  parent_id: null,
  title: "Özlem'in gizli notu",
  has_children: false,
};

afterEach(() => {
  vi.resetAllMocks();
});

describe("session", () => {
  it("drops the previous user's cached pages when another user signs in (AC-02.3)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(login).mockResolvedValue(undefined);
    vi.mocked(getMe).mockResolvedValue(OTHER_USER);
    // İkinci kullanıcının ağacı hiç gelmez: Ekranda ancak önbellekte kalan veri görünebilir.
    vi.mocked(getPageTree).mockReturnValue(new Promise(() => undefined));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(PAGE_TREE_KEY, [SECRET_PAGE]);
    renderApp("/giris", TEST_USER, queryClient);

    await userEvent.type(screen.getByLabelText("E-posta"), "umut@ornek.com");
    await userEvent.type(screen.getByLabelText("Şifre"), "umutun-sifresi");
    await userEvent.click(screen.getByRole("button", { name: "Giriş yap" }));

    expect(await screen.findByText("Umut")).toBeInTheDocument();
    expect(screen.queryByText("Özlem'in gizli notu")).not.toBeInTheDocument();
  });

  it("does not open the previous user's pages after sign out", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([SECRET_PAGE]);
    vi.mocked(logout).mockResolvedValue(undefined);
    vi.mocked(getMe).mockRejectedValue(UNAUTHORIZED);
    const router = renderApp("/");
    expect(await screen.findByText("Özlem'in gizli notu")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Çıkış yap" }));
    await screen.findByLabelText("E-posta");
    await act(() => router.navigate("/"));

    expect(await screen.findByLabelText("E-posta")).toBeInTheDocument();
    expect(screen.queryByText("Özlem'in gizli notu")).not.toBeInTheDocument();
  });

  it("sends the user to login when the session expires on a page (AC-02.4)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockRejectedValue(UNAUTHORIZED);
    vi.mocked(getMe).mockRejectedValue(UNAUTHORIZED);
    const router = renderApp(
      "/pages/5c6d7e8f-0000-4000-8000-000000000001",
      TEST_USER,
      createQueryClient(),
    );

    expect(await screen.findByRole("heading", { name: "Tekrar hoş geldin" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/giris");
    expect(router.state.location.search).toBe(
      "?donus=%2Fpages%2F5c6d7e8f-0000-4000-8000-000000000001",
    );
  });

  it("says the server cannot be reached when the session check fails for another reason", async () => {
    vi.mocked(getMe).mockRejectedValue(new ApiError(500, "INTERNAL_ERROR", "Hata."));

    renderApp("/", null);

    expect(
      await screen.findByText("Sunucuya ulaşılamadı. Sayfayı yenileyip tekrar dene."),
    ).toBeInTheDocument();
  });
});
