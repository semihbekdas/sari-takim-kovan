import type { Citation } from "../../api/chat";

/** Cevap metninin bir parçası: düz metin ya da tıklanabilir bir kaynak. */
export type AnswerPart =
  | { kind: "text"; start: number; text: string }
  | { kind: "citation"; start: number; citation: Citation };

// Kod (``` … ``` ve ` … `) bir bütün olarak eşleşir ki içindeki `liste[1]` kaynak sanılmasın;
// backend de atıfları ararken kod bölgelerini atlar (prompting.py, `_CODE`).
const CODE_OR_CITATION = /```[\s\S]*?```|`[^`\n]*`|\[(\d{1,2})\]/g;

/**
 * Cevap metnini düz metin ve kaynak parçalarına böler; ekran kaynakları bağlantı olarak çizer.
 *
 * Backend atıfları zaten `[1][2]` biçimine getirir ve kaynak listesinde olmayan numaraları siler
 * (AC-11.6). Yine de burada yalnızca listede karşılığı olan `[n]` bağlantı olur; başka her şey
 * (ör. `[2024]` ya da kod içindeki `liste[1]`) düz metin kalır. `start`, parçanın metindeki
 * yeridir ve React anahtarı olarak kullanılır.
 */
export function splitAnswer(answer: string, citations: readonly Citation[]): AnswerPart[] {
  const byIndex = new Map(citations.map((citation) => [citation.index, citation]));
  const parts: AnswerPart[] = [];
  let position = 0;
  for (const match of answer.matchAll(CODE_OR_CITATION)) {
    const citation = match[1] === undefined ? undefined : byIndex.get(Number(match[1]));
    if (citation === undefined) {
      continue; // kod bölgesi ya da listede olmayan numara: düz metin kalır
    }
    if (match.index > position) {
      parts.push({ kind: "text", start: position, text: answer.slice(position, match.index) });
    }
    parts.push({ kind: "citation", start: match.index, citation });
    position = match.index + match[0].length;
  }
  if (position < answer.length) {
    parts.push({ kind: "text", start: position, text: answer.slice(position) });
  }
  return parts;
}
