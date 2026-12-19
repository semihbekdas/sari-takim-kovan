import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getPageTree } from "../../../src/api/pages";
import { PageEditor } from "../../../src/features/editor/PageEditor";
import { editorSchema, type EditorBlocks } from "../../../src/features/editor/schema";

vi.mock("../../../src/api/pages");

describe("editorSchema", () => {
  it("offers only the block types the backend accepts (ADR-007, R-06)", () => {
    expect(Object.keys(editorSchema.blockSchema).sort()).toEqual([
      "bulletListItem",
      "checkListItem",
      "codeBlock",
      "heading",
      "numberedListItem",
      "paragraph",
      "quote",
    ]);
    expect(editorSchema.blockSchema.heading.propSchema.level.values).toEqual([1, 2, 3]);
    expect(Object.keys(editorSchema.inlineContentSchema).sort()).toEqual([
      "link",
      "pageMention",
      "text",
    ]);
  });
});

describe("PageEditor", () => {
  it("shows the saved content of the page", async () => {
    vi.mocked(getPageTree).mockResolvedValue([]);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PageEditor
          initialContent={[{ type: "heading", props: { level: 2 }, content: "Normalizasyon" }]}
          onChange={() => undefined}
        />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole("heading", { name: "Normalizasyon" })).toBeInTheDocument();
  });
});

/** Editörü boş açar ve `onChange`'e giden son içeriği okumayı sağlar. */
async function renderEmptyEditor() {
  vi.mocked(getPageTree).mockResolvedValue([]);
  const onChange = vi.fn<(content: EditorBlocks) => void>();
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <PageEditor initialContent={[]} onChange={onChange} />
    </QueryClientProvider>,
  );
  const editable = await waitFor(() => {
    const element = container.querySelector<HTMLElement>('[contenteditable="true"]');
    if (!element) throw new Error("editör henüz açılmadı");
    return element;
  });
  return { editable, onChange };
}

/** Kullanıcının başka bir yerden kopyaladığı içeriği editöre yapıştırır. */
function paste(target: HTMLElement, html: string, text: string) {
  const data: Record<string, string> = { "text/html": html, "text/plain": text };
  target.focus();
  fireEvent.paste(target, {
    clipboardData: {
      types: Object.keys(data).filter((type) => data[type] !== ""),
      files: [],
      items: [],
      getData: (type: string) => data[type] ?? "",
    },
  });
}

async function lastContent(onChange: ReturnType<typeof vi.fn<(content: EditorBlocks) => void>>) {
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  return JSON.stringify(onChange.mock.lastCall?.[0]);
}

describe("PageEditor yapıştırma (R-06)", () => {
  it("4. ve 5. seviye başlıkları 3. seviyeye indirir", async () => {
    const { editable, onChange } = await renderEmptyEditor();

    paste(editable, "<h4>Dört</h4><h5>Beş</h5>", "Dört\nBeş");

    await waitFor(() => {
      const content = onChange.mock.lastCall?.[0] ?? [];
      const levels = content.flatMap((block) =>
        block.type === "heading" ? [block.props?.level] : [],
      );
      expect(levels).toEqual([3, 3]);
    });
  });

  it("http ve https dışındaki bağlantıları düz metne çevirir", async () => {
    const { editable, onChange } = await renderEmptyEditor();

    paste(
      editable,
      "<p><a href='mailto:hoca@uni.edu.tr'>hoca</a> <a href='ftp://dosya.com'>ftp</a> " +
        "<a href='https://ornek.com'>site</a></p>",
      "hoca ftp site",
    );

    const content = await lastContent(onChange);
    expect(content).not.toContain("mailto:");
    expect(content).not.toContain("ftp:");
    expect(content).toContain("https://ornek.com");
    expect(content).toContain("hoca");
  });

  it("yapıştırılan e-posta adresini bağlantıya çevirmez", async () => {
    const { editable, onChange } = await renderEmptyEditor();

    paste(editable, "", "hoca@uni.edu.tr");

    const content = await lastContent(onChange);
    expect(content).toContain("hoca@uni.edu.tr");
    expect(content).not.toContain("mailto:");
  });
});

describe("PageEditor bağlantı penceresi (R-06, #102 U1)", () => {
  it("bağlantı penceresinden eklenen mailto bağlantısını düz metne çevirir", async () => {
    vi.mocked(getPageTree).mockResolvedValue([]);
    const onChange = vi.fn<(content: EditorBlocks) => void>();
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <PageEditor
          initialContent={[
            {
              type: "paragraph",
              content: [{ type: "link", href: "mailto:hoca@uni.edu.tr", content: "hoca" }],
            },
          ]}
          onChange={onChange}
        />
      </QueryClientProvider>,
    );
    const editable = await waitFor(() => {
      const element = container.querySelector<HTMLElement>('[contenteditable="true"]');
      if (!element) throw new Error("editör henüz açılmadı");
      return element;
    });

    paste(editable, "", " not");

    const content = await lastContent(onChange);
    expect(content).not.toContain("mailto:");
    expect(content).toContain("hoca");
  });
});

describe("PageEditor dili (#102, U6)", () => {
  it("editörün kendi yazılarını Türkçe gösterir", async () => {
    await renderEmptyEditor();

    // BlockNote boş satır yazısını sayfaya CSS kuralı olarak ekler.
    await waitFor(() => expect(placeholderRules()).toContain("Metin girin veya komutlar için"));
  });
});

function placeholderRules(): string {
  return [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
    .filter((text) => text.includes("placeholder-selector"))
    .join("\n");
}
