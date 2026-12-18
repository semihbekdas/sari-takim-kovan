import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../src/api/client";
import { getHealth } from "../../src/api/health";
import { deletePage, getPage, getPageTree, type Page } from "../../src/api/pages";
import { renderApp } from "./renderApp";

vi.mock("../../src/api/health");
vi.mock("../../src/api/pages");

const V = "1a2b3c4d-0000-4000-8000-00000000000a";
const N = "1a2b3c4d-0000-4000-8000-00000000000b";

const parent: Page = {
  id: V,
  parent_id: null,
  title: "Veritabanı",
  content: [],
  version: 1,
  index_status: "INDEXED",
  breadcrumbs: [],
};
const child: Page = {
  ...parent,
  id: N,
  parent_id: V,
  title: "Normalizasyon",
  breadcrumbs: [{ id: V, title: "Veritabanı" }],
};

beforeEach(() => {
  vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
  vi.mocked(getPage).mockImplementation((id) => Promise.resolve(id === V ? parent : child));
  vi.mocked(getPageTree).mockResolvedValue([
    { id: V, parent_id: null, title: "Veritabanı", has_children: true },
    { id: N, parent_id: V, title: "Normalizasyon", has_children: false },
  ]);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("DeletePageButton", () => {
  it("deletes after confirmation, removes the page from the menu and opens the parent (AC-06.1)", async () => {
    const user = userEvent.setup();
    vi.mocked(deletePage).mockResolvedValue(undefined);
    const router = renderApp(`/pages/${N}`);
    const menu = await screen.findByRole("navigation", { name: "Sayfalar" });
    expect(await screen.findByRole("link", { name: "Normalizasyon" })).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "Sayfayı sil" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "“Normalizasyon” ve bütün alt sayfaları silinecek.",
    );
    vi.mocked(getPageTree).mockResolvedValue([
      { id: V, parent_id: null, title: "Veritabanı", has_children: false },
    ]);
    await user.click(screen.getByRole("button", { name: "Sil" }));

    expect(deletePage).toHaveBeenCalledWith(N);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/pages/${V}`));
    await waitFor(() => expect(menu).not.toHaveTextContent("Normalizasyon"));
  });

  it("goes to the home page when a top-level page is deleted", async () => {
    const user = userEvent.setup();
    vi.mocked(deletePage).mockResolvedValue(undefined);
    const router = renderApp(`/pages/${V}`);

    await user.click(await screen.findByRole("button", { name: "Sayfayı sil" }));
    await user.click(screen.getByRole("button", { name: "Sil" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("does nothing when the user cancels", async () => {
    const user = userEvent.setup();
    renderApp(`/pages/${N}`);

    await user.click(await screen.findByRole("button", { name: "Sayfayı sil" }));
    await user.click(screen.getByRole("button", { name: "Vazgeç" }));

    expect(deletePage).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("shows an error and stays on the page when deleting fails", async () => {
    const user = userEvent.setup();
    vi.mocked(deletePage).mockRejectedValue(
      new ApiError(0, "NETWORK_ERROR", "Sunucuya ulaşılamadı."),
    );
    const router = renderApp(`/pages/${N}`);

    await user.click(await screen.findByRole("button", { name: "Sayfayı sil" }));
    await user.click(screen.getByRole("button", { name: "Sil" }));

    expect(await screen.findByText("Sayfa silinemedi.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/pages/${N}`);
  });

  it("moves the focus into the confirmation and back when cancelled (F12)", async () => {
    const user = userEvent.setup();
    renderApp(`/pages/${child.id}`);

    await user.click(await screen.findByRole("button", { name: "Sayfayı sil" }));
    expect(screen.getByRole("button", { name: "Vazgeç" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Vazgeç" }));
    expect(screen.getByRole("button", { name: "Sayfayı sil" })).toHaveFocus();
  });
});
