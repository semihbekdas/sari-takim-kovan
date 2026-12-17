import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../../src/api/client";
import { getHealth } from "../../../src/api/health";
import { getPageTree } from "../../../src/api/pages";
import { searchPages, type SearchResult } from "../../../src/api/search";
import { renderApp } from "../renderApp";

vi.mock("../../../src/api/health");
vi.mock("../../../src/api/pages");
vi.mock("../../../src/api/search");

const VERITABANI: SearchResult = {
  page_id: "v",
  title: "Veritabanı",
  heading_path: "Veritabanı › Normalizasyon",
  snippet: "3NF geçişli bağımlılığı kaldırır.",
  score: 0.82,
};
const OTOMOBIL: SearchResult = {
  page_id: "o",
  title: "Otomobil servis notları",
  heading_path: "Otomobil servis notları",
  snippet: "Yağ değişimi her 10.000 km'de yapılır.",
  score: 0.61,
};

function setUp() {
  vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
  vi.mocked(getPageTree).mockResolvedValue([]);
}

/** Listenin satırları; satır yoksa test burada düşer. */
function rows(list: HTMLElement): HTMLElement[] {
  const items = within(list).getAllByRole("listitem");
  expect(items.length).toBeGreaterThan(0);
  return items;
}

function found(items: SearchResult[]) {
  return { items, total: items.length, limit: 20, offset: 0 };
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("SearchPage", () => {
  it("is reachable from the left menu", async () => {
    setUp();
    const router = renderApp("/");

    await userEvent.click(screen.getByRole("link", { name: "Ara" }));

    expect(router.state.location.pathname).toBe("/search");
    expect(screen.getByRole("heading", { name: "Ara" })).toBeInTheDocument();
  });

  it("searches and lists each page with its section, snippet and link (US-10)", async () => {
    setUp();
    vi.mocked(searchPages).mockResolvedValue(found([VERITABANI, OTOMOBIL]));
    const router = renderApp("/search");

    await userEvent.type(screen.getByRole("searchbox", { name: "Aranacak metin" }), "3nf");
    await userEvent.click(screen.getByRole("button", { name: "Ara" }));

    const list = await screen.findByRole("list", { name: "Arama sonuçları" });
    const [first, second] = rows(list) as [HTMLElement, HTMLElement];
    expect(within(first).getByRole("link", { name: "Veritabanı" })).toHaveAttribute(
      "href",
      "/pages/v",
    );
    expect(first).toHaveTextContent("Veritabanı › Normalizasyon");
    expect(within(first).getByText("3NF").tagName).toBe("MARK");
    expect(second).toHaveTextContent("Yağ değişimi her 10.000 km'de yapılır.");
    expect(searchPages).toHaveBeenCalledWith("3nf", expect.anything());
    expect(router.state.location.search).toBe("?q=3nf");
  });

  it("does not repeat the title when the result has no section heading", async () => {
    setUp();
    vi.mocked(searchPages).mockResolvedValue(found([OTOMOBIL]));

    renderApp("/search?q=araba");

    const [item] = rows(await screen.findByRole("list")) as [HTMLElement];
    expect(within(item).getAllByText("Otomobil servis notları")).toHaveLength(1);
  });

  it("runs the search in the address again after a reload", async () => {
    setUp();
    vi.mocked(searchPages).mockResolvedValue(found([VERITABANI]));

    renderApp("/search?q=normalizasyon");

    expect(await screen.findByRole("link", { name: "Veritabanı" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveValue("normalizasyon");
  });

  it("says so when nothing matches", async () => {
    setUp();
    vi.mocked(searchPages).mockResolvedValue(found([]));

    renderApp("/search?q=uzay");

    expect(await screen.findByText("Bu aramayla ilgili bir sayfa bulunamadı.")).toBeInTheDocument();
  });

  it("says the search failed for any other error", async () => {
    setUp();
    vi.mocked(searchPages).mockRejectedValue(new ApiError(500, "INTERNAL_ERROR", "Hata."));

    renderApp("/search?q=uzay");

    expect(await screen.findByText("Arama yapılamadı.")).toBeInTheDocument();
  });

  it("explains when the search service is down (AC-10.5)", async () => {
    setUp();
    vi.mocked(searchPages).mockRejectedValue(
      new ApiError(503, "EXTERNAL_SERVICE_UNAVAILABLE", "Servis kapalı."),
    );

    renderApp("/search?q=uzay");

    expect(
      await screen.findByText("Arama şu anda yapılamıyor. Biraz sonra tekrar dene."),
    ).toBeInTheDocument();
  });

  it("searches again with the same text after the service comes back (#103, F5)", async () => {
    setUp();
    vi.mocked(searchPages)
      .mockRejectedValueOnce(new ApiError(503, "EXTERNAL_SERVICE_UNAVAILABLE", "Servis kapalı."))
      .mockResolvedValue(found([VERITABANI]));
    renderApp("/search?q=normalizasyon");
    await screen.findByText("Arama şu anda yapılamıyor. Biraz sonra tekrar dene.");

    await userEvent.click(screen.getByRole("button", { name: "Ara" }));

    expect(await screen.findByRole("link", { name: "Veritabanı" })).toBeInTheDocument();
    expect(searchPages).toHaveBeenCalledTimes(2);
  });

  it("announces loading, no results and errors to screen readers (#103, F12)", async () => {
    setUp();
    vi.mocked(searchPages)
      .mockResolvedValueOnce(found([]))
      .mockRejectedValue(new ApiError(500, "INTERNAL_ERROR", "Hata."));
    renderApp("/search?q=uzay");

    expect(screen.getByRole("status")).toHaveTextContent("Aranıyor…");
    expect(await screen.findByText("Bu aramayla ilgili bir sayfa bulunamadı.")).toHaveAttribute(
      "role",
      "status",
    );

    await userEvent.click(screen.getByRole("button", { name: "Ara" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Arama yapılamadı.");
  });

  it("shows the query of the address after going back (browser history)", async () => {
    setUp();
    vi.mocked(searchPages).mockResolvedValue(found([VERITABANI]));
    const router = renderApp("/search?q=ilk");

    await userEvent.clear(screen.getByRole("searchbox"));
    await userEvent.type(screen.getByRole("searchbox"), "ikinci");
    await userEvent.click(screen.getByRole("button", { name: "Ara" }));
    expect(router.state.location.search).toBe("?q=ikinci");
    await act(() => router.navigate(-1));

    expect(router.state.location.search).toBe("?q=ilk");
    expect(screen.getByRole("searchbox")).toHaveValue("ilk");
  });

  it("cuts a too long query in the address to 200 characters", async () => {
    setUp();
    vi.mocked(searchPages).mockResolvedValue(found([]));

    renderApp(`/search?q=${"a".repeat(250)}`);

    await screen.findByText("Bu aramayla ilgili bir sayfa bulunamadı.");
    expect(searchPages).toHaveBeenCalledWith("a".repeat(200), expect.anything());
  });

  it("asks the user to log in when the session is missing", async () => {
    setUp();
    vi.mocked(searchPages).mockRejectedValue(new ApiError(401, "UNAUTHENTICATED", "Oturum yok."));

    renderApp("/search?q=uzay");

    expect(await screen.findByText("Aramak için giriş yap.")).toBeInTheDocument();
  });

  it("does not search for an empty query", async () => {
    setUp();
    renderApp("/search");

    await userEvent.type(screen.getByRole("searchbox"), "   ");

    expect(screen.getByRole("button", { name: "Ara" })).toBeDisabled();
    expect(searchPages).not.toHaveBeenCalled();
  });
});
