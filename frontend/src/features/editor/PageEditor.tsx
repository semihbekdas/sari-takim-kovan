import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";

import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";

import { editorSchema, type EditorBlocks } from "./schema";

interface PageEditorProps {
  initialContent: EditorBlocks;
  onChange: (content: EditorBlocks) => void;
}

/** BlockNote editörü. Her değişiklikte güncel blok dizisini `onChange` ile bildirir. */
export function PageEditor({ initialContent, onChange }: Readonly<PageEditorProps>) {
  const editor = useCreateBlockNote({
    schema: editorSchema,
    // BlockNote boş dizi kabul etmez; boş sayfada editör tek boş paragrafla açılır.
    initialContent: initialContent.length > 0 ? initialContent : undefined,
  });
  return <BlockNoteView editor={editor} theme="light" onChange={() => onChange(editor.document)} />;
}
