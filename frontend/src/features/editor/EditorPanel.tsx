import type { Page } from "../../api/pages";
import { PageEditor } from "./PageEditor";
import type { EditorBlocks } from "./schema";
import { useAutosave, type SaveStatus } from "./useAutosave";

const SAVE_LABELS: Record<SaveStatus, string> = {
  idle: "",
  pending: "Kaydediliyor…",
  saving: "Kaydediliyor…",
  saved: "Kaydedildi",
  conflict: "",
  error: "Kaydedilemedi",
};

/** Sayfanın editörü ve kaydetme göstergesi (US-04). Çakışma uyarısı #51'in 2. parçasında. */
export function EditorPanel({ page }: Readonly<{ page: Page }>) {
  const { status, onChange } = useAutosave(page);
  return (
    <>
      <div className="editor-status">
        <span role="status">{SAVE_LABELS[status]}</span>
      </div>
      <PageEditor initialContent={page.content as EditorBlocks} onChange={onChange} />
    </>
  );
}
