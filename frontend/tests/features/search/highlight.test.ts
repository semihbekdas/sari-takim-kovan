import { describe, expect, it } from "vitest";

import { highlight } from "../../../src/features/search/highlight";

describe("highlight", () => {
  it("marks the query words in the snippet, ignoring case", () => {
    expect(highlight("Normalizasyon ve 3NF kuralları", "3nf normalizasyon")).toEqual([
      { text: "Normalizasyon", match: true },
      { text: " ve ", match: false },
      { text: "3NF", match: true },
      { text: " kuralları", match: false },
    ]);
  });

  it("treats Turkish İ and ı correctly", () => {
    expect(highlight("İstanbul'daki tarihi yerler", "istanbul")).toEqual([
      { text: "İstanbul", match: true },
      { text: "'daki tarihi yerler", match: false },
    ]);
    expect(highlight("ISITMA sistemi", "ısıtma")[0]).toEqual({ text: "ISITMA", match: true });
  });

  it("marks upper case I in English words and abbreviations typed in lower case (#133)", () => {
    expect(highlight("REST API ve WIFI ayarı", "api wifi")).toEqual([
      { text: "REST ", match: false },
      { text: "API", match: true },
      { text: " ve ", match: false },
      { text: "WIFI", match: true },
      { text: " ayarı", match: false },
    ]);
  });

  it("keeps the whole snippet when no query word appears (semantic match)", () => {
    expect(highlight("Otomobil servis notları", "araba bakımı")).toEqual([
      { text: "Otomobil servis notları", match: false },
    ]);
  });

  it("prefers the longer word and ignores one-letter words", () => {
    expect(highlight("veritabanı a", "veri veritabanı a")).toEqual([
      { text: "veritabanı", match: true },
      { text: " a", match: false },
    ]);
  });

  it("does not break on regular expression characters", () => {
    expect(highlight("C++ ve (parantez)", "c++ (parantez)")).toEqual([
      { text: "C++", match: true },
      { text: " ve ", match: false },
      { text: "(parantez)", match: true },
    ]);
  });

  it("returns nothing for an empty snippet", () => {
    expect(highlight("", "arama")).toEqual([]);
  });

  it("keeps the snippet whole when the query has no word to mark", () => {
    expect(highlight("Normal form", "a b")).toEqual([{ text: "Normal form", match: false }]);
  });
});
