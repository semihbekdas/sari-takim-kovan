import { apiRequest } from "./client";

/** Bir arama sonucu (docs/api-contract.md "Arama", `SearchResult`). */
export interface SearchResult {
  page_id: string;
  title: string;
  /** Parçanın bulunduğu bölüm, ör. "Veritabanı › Normalizasyon". */
  heading_path: string;
  /** Düz metin; vurgulamayı ekran yapar. */
  snippet: string;
  /** Kosinüs benzerliği (0–1). */
  score: number;
}

export interface SearchResultPage {
  items: SearchResult[];
  total: number;
  limit: number;
  offset: number;
}

/** Sorgu metnine göre en fazla 20 sayfa (US-10); her sayfa bir kez, en benzer önce. */
export function searchPages(query: string, signal?: AbortSignal): Promise<SearchResultPage> {
  const params = new URLSearchParams({ q: query, limit: "20" });
  return apiRequest<SearchResultPage>(`/search?${params.toString()}`, { signal });
}
