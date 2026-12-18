import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { logout } from "../../../src/api/auth";
import { getHealth } from "../../../src/api/health";
import { getPage, getPageTree, updatePage, type Page } from "../../../src/api/pages";
import { renderApp } from "../renderApp";

vi.mock("../../../src/api/auth");
vi.mock("../../../src/api/health");
vi.mock("../../../src/api/pages");
// Gerçek BlockNote yerine tıklanınca içerik değiştiren basit bir düğme.
vi.mock("../../../src/features/editor/PageEditor", () => ({
  PageEditor: ({ onChange }: { onChange: (content: unknown[]) => void }) => (
    <button type="button" onClick={() => onChange([{ type: "paragraph" }])}>
      yaz
    </button>
  ),
}));

const PAGE: Page = {
  id: "7d6c5b4a-0000-4000-8000-000000000001",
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

it("saves a change made just before logging out while the session is still open (F9)", async () => {
  vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
  vi.mocked(getPageTree).mockResolvedValue([]);
  vi.mocked(getPage).mockResolvedValue(PAGE);
  vi.mocked(updatePage).mockResolvedValue({ ...PAGE, version: 2 });
  vi.mocked(logout).mockResolvedValue(undefined);
  renderApp(`/pages/${PAGE.id}`);

  fireEvent.click(await screen.findByRole("button", { name: "yaz" }));
  fireEvent.click(screen.getByRole("button", { name: "Çıkış yap" }));

  await waitFor(() => expect(logout).toHaveBeenCalled());
  expect(updatePage).toHaveBeenCalledTimes(1);
  const [saveOrder] = vi.mocked(updatePage).mock.invocationCallOrder;
  const [logoutOrder] = vi.mocked(logout).mock.invocationCallOrder;
  expect(saveOrder).toBeLessThan(logoutOrder ?? 0);
});

it("logs out only after the pending save has finished (#102, U7)", async () => {
  let finishSave: (page: Page) => void = () => undefined;
  vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
  vi.mocked(getPageTree).mockResolvedValue([]);
  vi.mocked(getPage).mockResolvedValue(PAGE);
  vi.mocked(updatePage).mockReturnValue(
    new Promise<Page>((resolve) => {
      finishSave = resolve;
    }),
  );
  vi.mocked(logout).mockResolvedValue(undefined);
  renderApp(`/pages/${PAGE.id}`);

  fireEvent.click(await screen.findByRole("button", { name: "yaz" }));
  fireEvent.click(screen.getByRole("button", { name: "Çıkış yap" }));

  await waitFor(() => expect(updatePage).toHaveBeenCalledTimes(1));
  // Kayıt sürerken oturum kapanmaz; kapansaydı kayıt 401 alıp kaybolurdu.
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(logout).not.toHaveBeenCalled();

  finishSave({ ...PAGE, version: 2 });
  await waitFor(() => expect(logout).toHaveBeenCalled());
});
