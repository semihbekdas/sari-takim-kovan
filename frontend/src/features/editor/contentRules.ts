/**
 * Backend'in içerik kuralları (R-06, `backend/src/kovan/domain/content.py`) editör tarafında.
 * Şema yalnızca menüden eklenebilenleri sınırlar; yapıştırılan içerik de bu kurallara uymalıdır,
 * aksi halde sayfanın her kaydı 422 alır.
 */

const ALLOWED_LINK_PROTOCOLS = new Set(["http:", "https:"]);
export const MAX_HEADING_LEVEL = 3;

/** Bağlantı yalnızca http veya https ise kabul edilir; `mailto:`, `ftp:` vb. düz metin kalır. */
export function isAllowedLink(href: string): boolean {
  try {
    return ALLOWED_LINK_PROTOCOLS.has(new URL(href).protocol);
  } catch {
    return false;
  }
}

interface InlineLike {
  type?: string;
  href?: string;
  content?: unknown;
}

interface BlockLike {
  id?: string;
  type?: string;
  props?: object;
  content?: unknown;
  children?: BlockLike[];
}

function levelOf(block: BlockLike): number {
  const level = block.props && "level" in block.props ? block.props.level : undefined;
  return typeof level === "number" ? level : 0;
}

/** İzin verilenden derin başlıkların kimlikleri (alt bloklar dahil). */
export function tooDeepHeadingIds(blocks: readonly BlockLike[]): string[] {
  return blocks.flatMap((block) => [
    ...(block.type === "heading" && levelOf(block) > MAX_HEADING_LEVEL && block.id
      ? [block.id]
      : []),
    ...tooDeepHeadingIds(block.children ?? []),
  ]);
}

function isDisallowedLink(item: InlineLike): boolean {
  return item.type === "link" && !isAllowedLink(item.href ?? "");
}

/** Bağlantının yerine konacak metin parçaları. */
function linkText(item: InlineLike): unknown[] {
  return Array.isArray(item.content) ? (item.content as unknown[]) : [];
}

/**
 * İzin verilmeyen bağlantı içeren blokların düzeltilmiş içerikleri (alt bloklar dahil). Bağlantı
 * kendi metnine çevrilir. Bağlantı penceresi `isValidLink`'e bakmadığı için `mailto:` gibi
 * bağlantılar oradan eklenebiliyor (#102, U1).
 */
export function disallowedLinkFixes(
  blocks: readonly BlockLike[],
): { id: string; content: unknown[] }[] {
  return blocks.flatMap((block) => {
    const items = Array.isArray(block.content) ? (block.content as InlineLike[]) : [];
    const own =
      block.id && items.some(isDisallowedLink)
        ? [
            {
              id: block.id,
              content: items.flatMap((item) => (isDisallowedLink(item) ? linkText(item) : [item])),
            },
          ]
        : [];
    return [...own, ...disallowedLinkFixes(block.children ?? [])];
  });
}
