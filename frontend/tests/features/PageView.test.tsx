import { QueryClient } from "@tanstack/react-query";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../src/api/client";
import { getHealth } from "../../src/api/health";
import { getPage, getPageTree, updatePage, type Page } from "../../src/api/pages";
import { renderApp, TEST_USER } from "./renderApp";

vi.mock("../../src/api/health");
vi.mock("../../src/api/pages");

const PAGE: Page = {
  id: "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
  parent_id: null,
  title: "Notlar",
  content: [],
  version: 1,
  index_status: "INDEXED",
  breadcrumbs: [],
};

afterEach(() => {
  vi.resetAllMocks();
});

describe("PageView", () => {
  it("shows the breadcrumb above the open page (AC-05.2)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockResolvedValue({
      id: PAGE.id,
      parent_id: "v",
      title: "Normalizasyon",
      content: [],
      version: 3,
      index_status: "INDEXED",
      breadcrumbs: [
        { id: "d", title: "Dersler" },
        { id: "v", title: "Veritabanı" },
      ],
    });

    renderApp(`/pages/${PAGE.id}`);

    const breadcrumb = await screen.findByRole("navigation", { name: "Konum" });
    expect(breadcrumb).toHaveTextContent("DerslerVeritabanıNormalizasyon");
    expect(screen.getByRole("link", { name: "Dersler" })).toHaveAttribute("href", "/pages/d");
    expect(screen.getByRole("textbox", { name: "Sayfa başlığı" })).toHaveValue("Normalizasyon");
    expect(getPage).toHaveBeenCalledWith(PAGE.id, expect.anything());
  });

  it("says the page was not found for another user's or a missing page (R-04)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockRejectedValue(new ApiError(404, "PAGE_NOT_FOUND", "Sayfa bulunamadı."));

    renderApp("/pages/9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d");

    expect(await screen.findByText("Bu sayfa bulunamadı.")).toBeInTheDocument();
  });

  it("opens the editor with the latest version, not a stale cached one (F4)", async () => {
    const stale: Page = { ...PAGE, title: "Eski başlık", version: 1 };
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockResolvedValue({ ...PAGE, title: "Yeni başlık", version: 2 });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(["pages", PAGE.id], stale);

    renderApp(`/pages/${PAGE.id}`, TEST_USER, queryClient);

    expect(
      await screen.findByRole("textbox", { name: "Sayfa başlığı" }, { timeout: 2000 }),
    ).toHaveValue("Yeni başlık");
  });

  it("keeps the open page when refreshing it in the background fails (F8)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockRejectedValue(new ApiError(503, "SERVICE_UNAVAILABLE", "Kapalı."));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(["pages", PAGE.id], PAGE);

    renderApp(`/pages/${PAGE.id}`, TEST_USER, queryClient);

    await waitFor(() => expect(getPage).toHaveBeenCalled());
    expect(await screen.findByRole("textbox", { name: "Sayfa başlığı" })).toHaveValue("Notlar");
    expect(screen.queryByText("Sayfa yüklenemedi.")).not.toBeInTheDocument();
  });

  it("says 'not found' for a deleted page even when an old copy is cached (#102, U2)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockRejectedValue(new ApiError(404, "PAGE_NOT_FOUND", "Sayfa bulunamadı."));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(["pages", PAGE.id], PAGE);

    renderApp(`/pages/${PAGE.id}`, TEST_USER, queryClient);

    expect(await screen.findByText("Bu sayfa bulunamadı.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Sayfa başlığı" })).not.toBeInTheDocument();
  });

  it("updates the index status of the open page while it is being indexed (#102, U3)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
      vi.mocked(getPageTree).mockResolvedValue([]);
      vi.mocked(getPage).mockResolvedValue({ ...PAGE, index_status: "PENDING" });

      renderApp(`/pages/${PAGE.id}`);
      expect(await screen.findByText("İndeks: İndeksleniyor")).toBeInTheDocument();

      vi.mocked(getPage).mockResolvedValue(PAGE);
      await vi.advanceTimersByTimeAsync(5000);

      expect(await screen.findByText("İndeks: Güncel")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(["tree", "../auth/me", "abc"])(
    "says 'not found' without a request for an address that is not a page id: %s (F7)",
    async (pageId) => {
      vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
      vi.mocked(getPageTree).mockResolvedValue([]);

      renderApp(`/pages/${encodeURIComponent(pageId)}`);

      expect(await screen.findByText("Bu sayfa bulunamadı.")).toBeInTheDocument();
      expect(getPage).not.toHaveBeenCalled();
    },
  );

  it("shows a renamed page's new title in the menu and the breadcrumb (#61)", async () => {
    const page: Page = { ...PAGE, title: "Adsız" };
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([
      { id: PAGE.id, parent_id: null, title: "Adsız", has_children: false },
    ]);
    vi.mocked(getPage).mockResolvedValue(page);
    vi.mocked(updatePage).mockResolvedValue({ ...page, title: "Normalizasyon", version: 2 });
    renderApp(`/pages/${PAGE.id}`);
    const menu = await screen.findByRole("navigation", { name: "Sayfalar" });
    await screen.findByRole("link", { name: "Adsız" });

    vi.mocked(getPageTree).mockResolvedValue([
      { id: PAGE.id, parent_id: null, title: "Normalizasyon", has_children: false },
    ]);
    fireEvent.change(screen.getByRole("textbox", { name: "Sayfa başlığı" }), {
      target: { value: "Normalizasyon" },
    });

    await waitFor(() => expect(menu).toHaveTextContent("Normalizasyon"), { timeout: 3000 });
    expect(screen.getByRole("navigation", { name: "Konum" })).toHaveTextContent("Normalizasyon");
  });
});
