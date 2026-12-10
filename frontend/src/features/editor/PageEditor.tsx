import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";

import { filterSuggestionItems } from "@blocknote/core/extensions";
import { BlockNoteView } from "@blocknote/mantine";
import { SuggestionMenuController, useCreateBlockNote } from "@blocknote/react";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { getPageTree } from "../../api/pages";
import { PAGE_TREE_KEY } from "../pages/groupPages";
import { mentionItems, PageTitlesContext, pageTitles } from "./pageTitles";
import { editorSchema, type EditorBlocks } from "./schema";

interface PageEditorProps {
  initialContent: EditorBlocks;
  onChange: (content: EditorBlocks) => void;
}

/**
 * BlockNote editörü. Her değişiklikte güncel blok dizisini `onChange` ile bildirir. `@` yazınca
 * kullanıcının sayfaları önerilir; liste ayrı istek atmadan sol menünün ağacından gelir.
 */
export function PageEditor({ initialContent, onChange }: Readonly<PageEditorProps>) {
  const editor = useCreateBlockNote({
    schema: editorSchema,
    // BlockNote boş dizi kabul etmez; boş sayfada editör tek boş paragrafla açılır.
    initialContent: initialContent.length > 0 ? initialContent : undefined,
  });
  const tree = useQuery({ queryKey: PAGE_TREE_KEY, queryFn: ({ signal }) => getPageTree(signal) });
  const titles = useMemo(() => (tree.data ? pageTitles(tree.data) : null), [tree.data]);

  function insertMention(pageId: string) {
    editor.insertInlineContent([{ type: "pageMention", props: { pageId } }, " "]);
  }

  return (
    <PageTitlesContext.Provider value={titles}>
      <BlockNoteView editor={editor} theme="light" onChange={() => onChange(editor.document)}>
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
