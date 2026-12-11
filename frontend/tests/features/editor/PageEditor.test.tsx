import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getPageTree } from "../../../src/api/pages";
import { PageEditor } from "../../../src/features/editor/PageEditor";
import { editorSchema } from "../../../src/features/editor/schema";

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
