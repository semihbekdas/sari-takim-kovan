import { describe, expect, it } from "vitest";

import {
  disallowedLinkFixes,
  isAllowedLink,
  tooDeepHeadingIds,
} from "../../../src/features/editor/contentRules";

describe("isAllowedLink (R-06)", () => {
  it.each(["https://ornek.com", "http://ornek.com/a?b=1"])("%s kabul edilir", (href) => {
    expect(isAllowedLink(href)).toBe(true);
  });

  it.each(["mailto:hoca@uni.edu.tr", "ftp://dosya.com", "javascript:alert(1)", "ornek.com", ""])(
    "%s reddedilir",
    (href) => {
      expect(isAllowedLink(href)).toBe(false);
    },
  );
});

describe("tooDeepHeadingIds", () => {
  it("3'ten derin başlıkları alt bloklar dahil bulur", () => {
    const blocks = [
      { id: "a", type: "heading", props: { level: 3 } },
      { id: "b", type: "heading", props: { level: 4 } },
      {
        id: "c",
        type: "paragraph",
        props: {},
        children: [{ id: "d", type: "heading", props: { level: 6 } }],
      },
    ];

    expect(tooDeepHeadingIds(blocks)).toEqual(["b", "d"]);
  });
});

describe("disallowedLinkFixes (#102 U1)", () => {
  it("izin verilmeyen bağlantıyı metnine çevirir, izinli olana dokunmaz", () => {
    const blocks = [
      {
        id: "a",
        type: "paragraph",
        content: [
          { type: "text", text: "Yaz: ", styles: {} },
          {
            type: "link",
            href: "tel:5551234",
            content: [{ type: "text", text: "ara", styles: {} }],
          },
        ],
      },
      {
        id: "b",
        type: "paragraph",
        content: [{ type: "link", href: "https://ornek.com", content: [] }],
        children: [
          {
            id: "c",
            type: "paragraph",
            content: [
              {
                type: "link",
                href: "telegram.org",
                content: [{ type: "text", text: "t", styles: {} }],
              },
            ],
          },
        ],
      },
    ];

    expect(disallowedLinkFixes(blocks)).toEqual([
      {
        id: "a",
        content: [
          { type: "text", text: "Yaz: ", styles: {} },
          { type: "text", text: "ara", styles: {} },
        ],
      },
      { id: "c", content: [{ type: "text", text: "t", styles: {} }] },
    ]);
  });
});
