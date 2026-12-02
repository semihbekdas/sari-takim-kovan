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
  // Türkçe küçük harfe çevirme harf sayısını değiştirmez (İ→i, I→ı); konumlar aynı kalır.
  const lowered = toLower(text);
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
  const words = toLower(query)
    .split(/\s+/)
    .filter((word) => word.length >= MIN_WORD_LENGTH)
    // Uzun kelime önce denensin: "veri" ve "veritabanı" birlikte arandığında uzun olan kazansın.
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  return words.length === 0 ? null : new RegExp(words.join("|"), "gu");
}

function toLower(text: string): string {
  return text.toLocaleLowerCase("tr");
}

function escapeRegExp(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
