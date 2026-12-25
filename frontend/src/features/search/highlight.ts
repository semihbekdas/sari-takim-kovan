import { foldCase } from "../../foldCase";

/** Metnin bir parçası; `match` ise ekranda vurgulanır. */
export interface TextPart {
  text: string;
  match: boolean;
}

const MIN_WORD_LENGTH = 2;

/**
 * Sorgudaki kelimeleri metinde bulup parçalara ayırır (büyük/küçük harf ve Türkçe İ/ı duyarsız).
 * Anlamsal aramada sonuç sorgunun kelimelerini içermeyebilir; o zaman metin tek parça kalır.
 */
export function highlight(text: string, query: string): TextPart[] {
  if (text === "") {
    return [];
  }
  const pattern = wordPattern(query);
  if (pattern === null) {
    return [{ text, match: false }];
  }
  // foldCase harf sayısını değiştirmediği için bulunan konumlar asıl metinde de geçerlidir.
  const lowered = foldCase(text);
  const parts: TextPart[] = [];
  let last = 0;
  for (const found of lowered.matchAll(pattern)) {
    const start = found.index;
    const end = start + found[0].length;
    if (start > last) {
      parts.push({ text: text.slice(last, start), match: false });
    }
    parts.push({ text: text.slice(start, end), match: true });
    last = end;
  }
  if (last < text.length) {
    parts.push({ text: text.slice(last), match: false });
  }
  return parts;
}

function wordPattern(query: string): RegExp | null {
  const words = foldCase(query)
    .split(/\s+/)
    .filter((word) => word.length >= MIN_WORD_LENGTH)
    // Uzun kelime önce denensin: "veri" ve "veritabanı" birlikte arandığında uzun olan kazansın.
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  return words.length === 0 ? null : new RegExp(words.join("|"), "gu");
}

function escapeRegExp(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
