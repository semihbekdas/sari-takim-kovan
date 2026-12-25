/**
 * Karşılaştırma için küçük harfe çevirir; Türkçe İ, I ve ı harfleri de `i` sayılır. Böylece
 * "ing" ile "İngilizce", "api" ile "API" eşleşir (#133). Yalnızca Türkçe kural kullanılsaydı
 * "API" "apı" olurdu. Harf sayısı değişmez, metindeki konumlar aynı kalır.
 */
export function foldCase(text: string): string {
  return text.replace(/[İIı]/g, "i").toLowerCase();
}
