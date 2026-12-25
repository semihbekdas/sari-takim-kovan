import { readFileSync } from "node:fs";

import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../../src/api/client";
import { getPage, updatePage, type Page } from "../../../src/api/pages";
import { ME_KEY } from "../../../src/features/auth/session";
import { EditorPanel } from "../../../src/features/editor/EditorPanel";
import { PAGE_TREE_KEY } from "../../../src/features/pages/groupPages";
import { AUTOSAVE_DELAY_MS } from "../../../src/features/editor/useAutosave";

vi.mock("../../../src/api/pages");
// Gerçek BlockNote yerine her tıklamada farklı içerik bildiren basit bir düğme.
vi.mock("../../../src/features/editor/PageEditor", () => ({
  PageEditor: ({ onChange }: { onChange: (content: unknown[]) => void }) => (
    <button type="button" onClick={() => onChange([{ type: "paragraph", id: Math.random() }])}>
      yaz
    </button>
  ),
}));

const PAGE: Page = {
  id: "p",
  parent_id: null,
  title: "Notlar",
  content: [],
  version: 1,
  index_status: "INDEXED",
  breadcrumbs: [],
};

function saved(version: number): Page {
  return { ...PAGE, version, index_status: "PENDING" };
}

function renderPanel() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(["pages", "p"], PAGE);
  const { unmount } = render(
    <QueryClientProvider client={queryClient}>
      <EditorPanel page={PAGE} />
    </QueryClientProvider>,
  );
  return { queryClient, unmount };
}

/** Sayfayı uygulamadaki gibi önbellekten okuyan panel; yenileme gerçekten `getPage` çağırır. */
function LivePanel() {
  const page = useQuery({ queryKey: ["pages", "p"], queryFn: () => getPage("p") });
  return page.data ? <EditorPanel page={page.data} /> : null;
}

function renderLivePanel() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  queryClient.setQueryData(["pages", "p"], PAGE);
  render(
    <QueryClientProvider client={queryClient}>
      <LivePanel />
    </QueryClientProvider>,
  );
}

function rename(title: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "Sayfa başlığı" }), {
    target: { value: title },
  });
}

function type() {
  fireEvent.click(screen.getByRole("button", { name: "yaz" }));
}

async function wait(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

/** Tarayıcının F5'te ya da sekme kapanırken gönderdiği olay; `true`: kullanıcıya sorulur. */
function closeTab(): boolean {
  const event = new Event("beforeunload", { cancelable: true });
  act(() => {
    window.dispatchEvent(event);
  });
  return event.defaultPrevented;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("EditorPanel", () => {
  it("saves one second after typing stops and shows 'Kaydedildi' (AC-04.1)", async () => {
    vi.mocked(updatePage).mockResolvedValue(saved(2));
    renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS - 1);
    expect(updatePage).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Kaydediliyor…");

    await wait(1);
    expect(updatePage).toHaveBeenCalledWith("p", expect.objectContaining({ version: 1 }));
    expect(screen.getByRole("status")).toHaveTextContent("Kaydedildi");
  });

  it("sends a single save for quick consecutive edits", async () => {
    vi.mocked(updatePage).mockResolvedValue(saved(2));
    renderPanel();

    type();
    await wait(500);
    type();
    await wait(AUTOSAVE_DELAY_MS);

    expect(updatePage).toHaveBeenCalledTimes(1);
  });

  it("sends an edit made during a save with the new version, not the old one", async () => {
    let finishFirst: (page: Page) => void = () => undefined;
    vi.mocked(updatePage)
      .mockImplementationOnce(() => new Promise((resolve) => (finishFirst = resolve)))
      .mockResolvedValueOnce(saved(3));
    renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS); // 1. kayıt başladı, henüz bitmedi
    type();
    await wait(AUTOSAVE_DELAY_MS);
    await act(async () => finishFirst(saved(2)));

    expect(updatePage).toHaveBeenCalledTimes(2);
    expect(vi.mocked(updatePage)).toHaveBeenLastCalledWith(
      "p",
      expect.objectContaining({ version: 2 }),
    );
  });

  it("warns on 409, stops saving and reloads the page on request (AC-04.3)", async () => {
    vi.mocked(updatePage)
      .mockRejectedValueOnce(
        new ApiError(409, "VERSION_CONFLICT", "Sayfa başka bir yerde değiştirildi."),
      )
      .mockResolvedValueOnce(saved(6));
    vi.mocked(getPage).mockResolvedValue(saved(5));
    renderLivePanel();

    type();
    await wait(AUTOSAVE_DELAY_MS);
    expect(screen.getByRole("alert")).toHaveTextContent("başka bir yerde değiştirildi");

    type();
    await wait(AUTOSAVE_DELAY_MS);
    expect(updatePage).toHaveBeenCalledTimes(1);

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Sayfayı yenile" })));
    expect(getPage).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Yenilemeden sonra kayıt sunucudaki güncel sürümle sürer.
    type();
    await wait(AUTOSAVE_DELAY_MS);
    expect(vi.mocked(updatePage)).toHaveBeenLastCalledWith(
      "p",
      expect.objectContaining({ version: 5 }),
    );
  });

  it("shows 'Kaydedilemedi' when a save fails for a reason other than 409", async () => {
    vi.mocked(updatePage).mockRejectedValue(new ApiError(503, "SERVICE_UNAVAILABLE", "Kapalı."));
    renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS);

    expect(screen.getByText("Kaydedilemedi")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("checks the session again when a save gets 401, so the user is sent to login (#103, F2)", async () => {
    vi.mocked(updatePage).mockRejectedValue(new ApiError(401, "UNAUTHENTICATED", "Oturum yok."));
    const { queryClient } = renderPanel();
    queryClient.setQueryData(ME_KEY, { id: "u1" });

    type();
    await wait(AUTOSAVE_DELAY_MS);

    expect(queryClient.getQueryState(ME_KEY)?.isInvalidated).toBe(true);
  });

  it("keeps a change that failed to save and sends it when leaving the page", async () => {
    vi.mocked(updatePage)
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(saved(2));
    const { unmount } = renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS);
    expect(screen.getByText("Kaydedilemedi")).toBeInTheDocument();

    unmount();

    expect(updatePage).toHaveBeenCalledTimes(2);
    expect(vi.mocked(updatePage).mock.calls[1]?.[1]).toEqual(
      vi.mocked(updatePage).mock.calls[0]?.[1],
    );
  });

  it("keeps the saved page in the cache when an older re-read finishes after the save (#133)", async () => {
    let finishRead: (page: Page) => void = () => undefined;
    vi.mocked(getPage).mockReturnValue(
      new Promise<Page>((resolve) => {
        finishRead = resolve;
      }),
    );
    vi.mocked(updatePage).mockResolvedValue(saved(2));
    const { queryClient } = renderPanel();
    // Ör. indeks durumu için yapılan yeniden okuma (U3) kayıttan önce başlıyor, sonra bitiyor.
    void queryClient.fetchQuery({ queryKey: ["pages", "p"], queryFn: () => getPage("p") });

    type();
    await wait(AUTOSAVE_DELAY_MS);
    expect(updatePage).toHaveBeenCalledTimes(1);
    await act(async () => {
      finishRead(PAGE); // kayıttan önceki sürüm (1)
      await Promise.resolve();
    });

    expect(queryClient.getQueryData<Page>(["pages", "p"])?.version).toBe(2);
  });

  it("shows the index status of the page (AC-12.1)", async () => {
    vi.mocked(updatePage).mockResolvedValue(saved(2));
    renderPanel();

    expect(screen.getByText("İndeks: Güncel")).toBeInTheDocument();
  });

  it("saves a new title with the content in one request and refreshes the menu (#61)", async () => {
    vi.mocked(updatePage).mockResolvedValue({ ...saved(2), title: "Veritabanı" });
    const { queryClient } = renderPanel();
    const refresh = vi.spyOn(queryClient, "invalidateQueries");

    type();
    rename("Veritabanı");
    await wait(AUTOSAVE_DELAY_MS);

    expect(updatePage).toHaveBeenCalledTimes(1);
    expect(updatePage).toHaveBeenCalledWith(
      "p",
      expect.objectContaining({ title: "Veritabanı", content: [expect.anything()] }),
    );
    expect(refresh).toHaveBeenCalledWith({ queryKey: PAGE_TREE_KEY });
    // Breadcrumb bu önbellekten çizilir.
    expect(queryClient.getQueryData<Page>(["pages", "p"])?.title).toBe("Veritabanı");
  });

  it("does not refresh the menu when only the content changes", async () => {
    vi.mocked(updatePage).mockResolvedValue(saved(2));
    const { queryClient } = renderPanel();
    const refresh = vi.spyOn(queryClient, "invalidateQueries");

    type();
    await wait(AUTOSAVE_DELAY_MS);

    expect(updatePage).toHaveBeenCalledWith("p", expect.objectContaining({ title: "Notlar" }));
    expect(refresh).not.toHaveBeenCalled();
  });

  it("sends a pending change right away when leaving the page (#61)", async () => {
    vi.mocked(updatePage).mockResolvedValue(saved(2));
    const { unmount } = renderPanel();

    type();
    await wait(300);
    unmount();

    expect(updatePage).toHaveBeenCalledTimes(1);
    await wait(AUTOSAVE_DELAY_MS);
    expect(updatePage).toHaveBeenCalledTimes(1);
  });

  it("sends a pending change right away and asks before the tab is reloaded or closed (AC-04.1, #133)", async () => {
    vi.mocked(updatePage).mockResolvedValue(saved(2));
    renderPanel();

    type();
    await wait(300);
    expect(closeTab()).toBe(true);
    expect(updatePage).toHaveBeenCalledTimes(1);

    // Kullanıcı sayfada kalırsa kayıt biter; aynı değişiklik ikinci kez gönderilmez.
    await wait(AUTOSAVE_DELAY_MS);
    expect(updatePage).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Kaydedildi");
    expect(closeTab()).toBe(false);
  });

  it("asks before the tab is closed while a save is still running (#133)", async () => {
    vi.mocked(updatePage).mockReturnValue(new Promise<Page>(() => undefined));
    renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS); // kayıt başladı, bitmedi

    expect(closeTab()).toBe(true);
    expect(updatePage).toHaveBeenCalledTimes(1);
  });

  it("asks before the tab is closed while a change could not be saved (#133)", async () => {
    vi.mocked(updatePage).mockRejectedValue(new ApiError(503, "SERVICE_UNAVAILABLE", "Kapalı."));
    renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS);

    expect(closeTab()).toBe(true);
  });

  it("does not ask when there is nothing to save or the page is no longer open (#133)", async () => {
    vi.mocked(updatePage).mockRejectedValue(new ApiError(503, "SERVICE_UNAVAILABLE", "Kapalı."));
    const { unmount } = renderPanel();
    expect(closeTab()).toBe(false);

    type();
    await act(async () => unmount());

    expect(closeTab()).toBe(false);
  });

  it("does not ask or send again after a 409, the user was already warned (AC-04.3, #133)", async () => {
    vi.mocked(updatePage).mockRejectedValue(new ApiError(409, "VERSION_CONFLICT", "Değişti."));
    renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS);
    type();

    expect(closeTab()).toBe(false);
    expect(updatePage).toHaveBeenCalledTimes(1);
  });

  it("keeps the conflict warning in view while a long page is scrolled (AC-04.3, #133)", async () => {
    const styles = document.createElement("style");
    styles.textContent = readFileSync("src/styles.css", "utf8");
    document.head.append(styles);
    vi.mocked(updatePage).mockRejectedValue(new ApiError(409, "VERSION_CONFLICT", "Değişti."));
    renderPanel();

    type();
    await wait(AUTOSAVE_DELAY_MS);

    expect(screen.getByRole("alert")).toHaveStyle({ position: "sticky", top: "0px" });
    styles.remove();
  });

  it("sends nothing when leaving the page without changes", () => {
    const { unmount } = renderPanel();

    unmount();

    expect(updatePage).not.toHaveBeenCalled();
  });
});
