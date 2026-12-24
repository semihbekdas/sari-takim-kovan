import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getPageTree } from "../../../src/api/pages";
import { PageEditor } from "../../../src/features/editor/PageEditor";
import { filterByTitle, mentionItems } from "../../../src/features/editor/pageTitles";
import type { EditorBlocks } from "../../../src/features/editor/schema";

vi.mock("../../../src/api/pages");

const TREE = [
  { id: "v", parent_id: null, title: "Veritabanı", has_children: true },
  { id: "n", parent_id: "v", title: "Normalizasyon", has_children: false },
];

function mention(pageId: string): EditorBlocks {
  return [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Bkz. ", styles: {} },
        { type: "pageMention", props: { pageId } },
      ],
    },
  ];
}

function renderEditor(initialContent: EditorBlocks, onChange = vi.fn()) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      {
        path: "/pages/:pageId",
        element: <PageEditor initialContent={initialContent} onChange={onChange} />,
      },
    ],
    { initialEntries: ["/pages/p"] },
  );
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, onChange };
}

beforeEach(() => {
  vi.mocked(getPageTree).mockResolvedValue(TREE);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("@ page mention", () => {
  it("adds a link to the chosen page from the @ menu (AC-07.1)", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor([]);
    const editor = await screen.findByRole("textbox");

    await user.click(editor);
    await user.keyboard("@Norm");
    await user.click(await screen.findByRole("option", { name: /Normalizasyon/ }));

    expect(await screen.findByRole("link", { name: "@Normalizasyon" })).toBeInTheDocument();
    const saved = JSON.stringify(onChange.mock.lastCall?.[0]);
    expect(saved).toContain('"type":"pageMention"');
    expect(saved).toContain('"pageId":"n"');
  });

  it("finds a title with İ from the @ menu when it is typed in lower case (AC-07.1, #133)", async () => {
    vi.mocked(getPageTree).mockResolvedValue([
      ...TREE,
      { id: "i", parent_id: null, title: "İngilizce", has_children: false },
    ]);
    const user = userEvent.setup();
    renderEditor([]);

    await user.click(await screen.findByRole("textbox"));
    await user.keyboard("@ing");

    expect(await screen.findByRole("option", { name: /İngilizce/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Normalizasyon/ })).not.toBeInTheDocument();
  });

  it.each([
    ["ing", "İngilizce"],
    ["İNG", "İngilizce"],
    ["ışık", "Işık"],
    ["IŞIK", "Işık"],
    ["api", "API Tasarımı"],
    ["TASARIMI", "API Tasarımı"],
    ["inj", "SQL Injection"],
    ["çalış", "Çalışma"],
  ])("matches %s with the title %s (#133)", (query, title) => {
    const pages = ["İngilizce", "Işık", "API Tasarımı", "SQL Injection", "Çalışma"].map((name) => ({
      title: name,
    }));

    expect(filterByTitle(pages, query)).toEqual([{ title }]);
  });

  it("opens the target page when the link is clicked (AC-07.2)", async () => {
    const user = userEvent.setup();
    const { router } = renderEditor(mention("n"));

    await user.click(await screen.findByRole("link", { name: "@Normalizasyon" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/pages/n"));
  });

  it("shows deleted page for a target that is not in the tree (AC-07.3)", async () => {
    renderEditor(mention("silinmis"));

    expect(await screen.findByText("silinmiş sayfa")).toHaveClass("page-mention--deleted");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("lists every page of the tree in the @ menu", () => {
    const insert = vi.fn();
    const items = mentionItems(TREE, insert);

    expect(items.map((item) => item.title)).toEqual(["Veritabanı", "Normalizasyon"]);
    items.find((item) => item.title === "Normalizasyon")?.onItemClick();
    expect(insert).toHaveBeenCalledWith("n");
  });
});
