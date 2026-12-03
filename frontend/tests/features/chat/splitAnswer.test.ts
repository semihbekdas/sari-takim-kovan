import { describe, expect, it } from "vitest";

import type { Citation } from "../../../src/api/chat";
import { splitAnswer } from "../../../src/features/chat/splitAnswer";

const first: Citation = { index: 1, page_id: "v", page_title: "Veritabanı", heading_path: "" };
const second: Citation = { index: 2, page_id: "b", page_title: "BCNF", heading_path: "" };

describe("splitAnswer", () => {
  it("splits the answer into text and sources, in order", () => {
    expect(splitAnswer("A [1] B [2][1].", [first, second])).toEqual([
      { kind: "text", start: 0, text: "A " },
      { kind: "citation", start: 2, citation: first },
      { kind: "text", start: 5, text: " B " },
      { kind: "citation", start: 8, citation: second },
      { kind: "citation", start: 11, citation: first },
      { kind: "text", start: 14, text: "." },
    ]);
  });

  it("leaves numbers that are not in the source list as plain text", () => {
    expect(splitAnswer("Proje [2024] yılında [3] başladı [1]", [first])).toEqual([
      { kind: "text", start: 0, text: "Proje [2024] yılında [3] başladı " },
      { kind: "citation", start: 33, citation: first },
    ]);
  });

  it("leaves numbers inside inline and fenced code as plain text", () => {
    const answer = "`items[1]` diziden okur [1].\n```\nliste[2]\n```";

    expect(splitAnswer(answer, [first, second])).toEqual([
      { kind: "text", start: 0, text: "`items[1]` diziden okur " },
      { kind: "citation", start: 24, citation: first },
      { kind: "text", start: 27, text: ".\n```\nliste[2]\n```" },
    ]);
  });

  it("returns the whole text when there are no sources", () => {
    expect(splitAnswer("Sayfalarında bu konuda bilgi bulamadım.", [])).toEqual([
      { kind: "text", start: 0, text: "Sayfalarında bu konuda bilgi bulamadım." },
    ]);
    expect(splitAnswer("", [])).toEqual([]);
  });
});
