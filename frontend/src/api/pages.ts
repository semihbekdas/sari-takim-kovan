import { apiRequest } from "./client";

/** Sol menüdeki bir sayfa (docs/api-contract.md "Sayfalar", `TreeNode`). */
export interface TreeNode {
  id: string;
  parent_id: string | null;
  title: string;
  has_children: boolean;
}

/** Breadcrumb'daki bir üst sayfa; en üstteki önce gelir (AC-05.2). */
export interface Breadcrumb {
  id: string;
  title: string;
}

/** `POST /pages`, `GET /pages/{id}` ve `PUT /pages/{id}` yanıtı. */
export interface Page {
  id: string;
  parent_id: string | null;
  title: string;
  /** Editörün blok dizisi; biçimi backend'de doğrulanır (R-06). */
  content: unknown[];
  version: number;
  index_status: "INDEXED" | "PENDING" | "FAILED";
  breadcrumbs: Breadcrumb[];
}

/** Sol menü: kullanıcının sayfaları, kardeşler başlığa göre Türkçe alfabetik (AC-05.1). */
export function getPageTree(signal?: AbortSignal): Promise<TreeNode[]> {
  return apiRequest<TreeNode[]>("/pages/tree", { signal });
}

export function getPage(pageId: string, signal?: AbortSignal): Promise<Page> {
  return apiRequest<Page>(`/pages/${pageId}`, { signal });
}

/** Yeni sayfa; `parentId` verilirse alt sayfa olur. Başlık boşsa backend "Adsız" yapar (R-03). */
export function createPage(parentId: string | null): Promise<Page> {
  return apiRequest<Page>("/pages", { method: "POST", body: { parent_id: parentId } });
}

/** Kaydetme gövdesi; `version` istemcinin elindeki sürümdür (R-07). */
export interface PageUpdate {
  title: string;
  content: unknown[];
  version: number;
}

/** Sayfayı kaydeder. Sürüm eskiyse backend 409 `VERSION_CONFLICT` döner (AC-04.3). */
export function updatePage(pageId: string, update: PageUpdate): Promise<Page> {
  return apiRequest<Page>(`/pages/${pageId}`, { method: "PUT", body: update });
}

/** Sayfayı ve bütün alt sayfalarını siler (R-08). Başkasının ya da olmayan sayfa 404 döner. */
export function deletePage(pageId: string): Promise<void> {
  return apiRequest<undefined>(`/pages/${pageId}`, { method: "DELETE" });
}
