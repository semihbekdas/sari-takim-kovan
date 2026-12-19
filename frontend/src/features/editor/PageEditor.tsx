import "@blocknote/mantine/style.css";

import { filterSuggestionItems } from "@blocknote/core/extensions";
import { tr } from "@blocknote/core/locales";
import { BlockNoteView } from "@blocknote/mantine";
import { SuggestionMenuController, useCreateBlockNote } from "@blocknote/react";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { getPageTree } from "../../api/pages";
import { PAGE_TREE_KEY } from "../pages/groupPages";
import {
  disallowedLinkFixes,
  isAllowedLink,
  MAX_HEADING_LEVEL,
  tooDeepHeadingIds,
} from "./contentRules";
import { mentionItems, PageTitlesContext, pageTitles } from "./pageTitles";
import { editorSchema, type EditorBlocks } from "./schema";

interface PageEditorProps {
  initialContent: EditorBlocks;
  onChange: (content: EditorBlocks) => void;
}

/**
 * BlockNote editörü. Her değişiklikte güncel blok dizisini `onChange` ile bildirir. `@` yazınca
 * kullanıcının sayfaları önerilir; liste ayrı istek atmadan sol menünün ağacından gelir.
 * Yapıştırılan ya da bağlantı penceresinden eklenen içerik de backend kurallarına uydurulur (R-06):
 * http/https dışındaki bağlantılar düz metin kalır, 4–6. seviye başlıklar 3. seviyeye iner.
 */
export function PageEditor({ initialContent, onChange }: Readonly<PageEditorProps>) {
  const editor = useCreateBlockNote({
    schema: editorSchema,
    // BlockNote boş dizi kabul etmez; boş sayfada editör tek boş paragrafla açılır.
    initialContent: initialContent.length > 0 ? initialContent : undefined,
    links: { isValidLink: isAllowedLink },
    // Menüler, ipuçları ve boş satır yazısı Türkçe (#102, U6).
    dictionary: tr,
  });
  const tree = useQuery({ queryKey: PAGE_TREE_KEY, queryFn: ({ signal }) => getPageTree(signal) });
  const titles = useMemo(() => (tree.data ? pageTitles(tree.data) : null), [tree.data]);

  function handleChange() {
    const tooDeep = tooDeepHeadingIds(editor.document);
    if (tooDeep.length > 0) {
      // Düzeltme yeni bir değişiklik olarak bu fonksiyonu tekrar çağırır; kaydedilen o olur.
      for (const id of tooDeep) editor.updateBlock(id, { props: { level: MAX_HEADING_LEVEL } });
      return;
    }
    const badLinks = disallowedLinkFixes(editor.document);
    if (badLinks.length > 0) {
      // Bağlantı penceresinden eklenen `mailto:` vb. de düz metne iner (#102, U1).
      for (const { id, content } of badLinks) {
        editor.updateBlock(id, { content: content as EditorBlocks[number]["content"] });
      }
      return;
    }
    onChange(editor.document);
  }

  function insertMention(pageId: string) {
    editor.insertInlineContent([{ type: "pageMention", props: { pageId } }, " "]);
  }

  return (
    <PageTitlesContext.Provider value={titles}>
      <BlockNoteView editor={editor} theme="light" onChange={handleChange}>
        <SuggestionMenuController
          triggerCharacter="@"
          getItems={(query) =>
            Promise.resolve(
              filterSuggestionItems(mentionItems(tree.data ?? [], insertMention), query),
            )
          }
        />
      </BlockNoteView>
    </PageTitlesContext.Provider>
  );
}
