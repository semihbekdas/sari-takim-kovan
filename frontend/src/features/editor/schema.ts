import {
  BlockNoteSchema,
  createHeadingBlockSpec,
  defaultBlockSpecs,
  defaultInlineContentSpecs,
} from "@blocknote/core";

import { pageMentionSpec } from "./mentionSpec";

/**
 * Editör yalnızca backend'in kabul ettiği blokları sunar (ADR-007, R-06; backend listesi
 * `domain/content.py`). BlockNote'un tablo, görsel, video, ses, dosya, açılır liste ve ayırıcı
 * blokları kapalıdır; aksi halde kullanıcı backend'in 422 ile reddedeceği bir blok ekleyebilirdi.
 * Satır içinde metin, bağlantı ve `@` sayfa bağlantısı (`pageMention`, F-15) vardır.
 */
export const editorSchema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph: defaultBlockSpecs.paragraph,
    heading: createHeadingBlockSpec({ levels: [1, 2, 3], allowToggleHeadings: false }),
    bulletListItem: defaultBlockSpecs.bulletListItem,
    numberedListItem: defaultBlockSpecs.numberedListItem,
    checkListItem: defaultBlockSpecs.checkListItem,
    codeBlock: defaultBlockSpecs.codeBlock,
    quote: defaultBlockSpecs.quote,
  },
  inlineContentSpecs: {
    text: defaultInlineContentSpecs.text,
    link: defaultInlineContentSpecs.link,
    pageMention: pageMentionSpec,
  },
});

/** Editörün ürettiği blok dizisi; `PUT /pages/{id}` gövdesindeki `content` budur. */
export type EditorBlocks = (typeof editorSchema.PartialBlock)[];
