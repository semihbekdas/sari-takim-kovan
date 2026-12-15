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

interface BlockLike {
  id?: string;
  type?: string;
  props?: object;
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
