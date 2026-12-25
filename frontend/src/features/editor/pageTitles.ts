import { createContext } from "react";

import type { TreeNode } from "../../api/pages";
import { foldCase } from "../../foldCase";

/**
 * Sayfa kimliğinden güncel başlığa harita; kaynak, zaten yüklü olan `/pages/tree` yanıtıdır
 * (docs/api-contract.md, "`@` bağlantıları için ayrı bir uç nokta yoktur"). `null`: ağaç yükleniyor.
 */
export const PageTitlesContext = createContext<ReadonlyMap<string, string> | null>(null);

export function pageTitles(pages: readonly TreeNode[]): ReadonlyMap<string, string> {
  return new Map(pages.map((page) => [page.id, page.title]));
}

/** `@` menüsündeki sayfalar; seçilince imlecin yerine o sayfaya bağlantı eklenir (AC-07.1). */
export function mentionItems(pages: readonly TreeNode[], insert: (pageId: string) => void) {
  return pages.map((page) => ({ title: page.title, onItemClick: () => insert(page.id) }));
}

/** Başlığında sorgu geçen öğeler; büyük/küçük harf ve Türkçe İ/ı ayrımı yapılmaz (`foldCase`). */
export function filterByTitle<T extends { title: string }>(
  items: readonly T[],
  query: string,
): T[] {
  const wanted = foldCase(query);
  return items.filter((item) => foldCase(item.title).includes(wanted));
}
