import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../src/api/client";
import { getHealth } from "../../src/api/health";
import { getPage, getPageTree, updatePage, type Page } from "../../src/api/pages";
import { renderApp } from "./renderApp";

vi.mock("../../src/api/health");
vi.mock("../../src/api/pages");

afterEach(() => {
  vi.resetAllMocks();
});

describe("PageView", () => {
  it("shows the breadcrumb above the open page (AC-05.2)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockResolvedValue({
      id: "n",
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

    renderApp("/pages/n");

    const breadcrumb = await screen.findByRole("navigation", { name: "Konum" });
    expect(breadcrumb).toHaveTextContent("DerslerVeritabanıNormalizasyon");
    expect(screen.getByRole("link", { name: "Dersler" })).toHaveAttribute("href", "/pages/d");
    expect(screen.getByRole("textbox", { name: "Sayfa başlığı" })).toHaveValue("Normalizasyon");
    expect(getPage).toHaveBeenCalledWith("n", expect.anything());
  });

  it("says the page was not found for another user's or a missing page (R-04)", async () => {
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([]);
    vi.mocked(getPage).mockRejectedValue(new ApiError(404, "PAGE_NOT_FOUND", "Sayfa bulunamadı."));

    renderApp("/pages/baskasinin");

    expect(await screen.findByText("Bu sayfa bulunamadı.")).toBeInTheDocument();
  });

  it("shows a renamed page's new title in the menu and the breadcrumb (#61)", async () => {
    const page: Page = {
      id: "n",
      parent_id: null,
      title: "Adsız",
      content: [],
      version: 1,
      index_status: "INDEXED",
      breadcrumbs: [],
    };
    vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
    vi.mocked(getPageTree).mockResolvedValue([
      { id: "n", parent_id: null, title: "Adsız", has_children: false },
    ]);
    vi.mocked(getPage).mockResolvedValue(page);
    vi.mocked(updatePage).mockResolvedValue({ ...page, title: "Normalizasyon", version: 2 });
    renderApp("/pages/n");
    const menu = await screen.findByRole("navigation", { name: "Sayfalar" });
    await screen.findByRole("link", { name: "Adsız" });

    vi.mocked(getPageTree).mockResolvedValue([
      { id: "n", parent_id: null, title: "Normalizasyon", has_children: false },
    ]);
    fireEvent.change(screen.getByRole("textbox", { name: "Sayfa başlığı" }), {
      target: { value: "Normalizasyon" },
    });

    await waitFor(() => expect(menu).toHaveTextContent("Normalizasyon"), { timeout: 3000 });
    expect(screen.getByRole("navigation", { name: "Konum" })).toHaveTextContent("Normalizasyon");
  });
});
