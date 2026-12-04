import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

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

/** Başlık en çok 200 karakter; boş bırakılırsa backend "Adsız" yapar (R-03). */
const TITLE_MAX_LENGTH = 200;

const INDEX_LABELS: Record<Page["index_status"], string> = {
  INDEXED: "Güncel",
  PENDING: "İndeksleniyor",
  FAILED: "Hata",
};

/** Sayfanın başlığı ve editörü, kaydetme göstergesi, indeks durumu ve sürüm çakışması uyarısı (US-04). */
export function EditorPanel({ page }: Readonly<{ page: Page }>) {
  const queryClient = useQueryClient();
  // Yenilemede editör yeniden kurulur; böylece sunucudaki güncel içerik ve sürüm yüklenir.
  const [reloads, setReloads] = useState(0);

  async function reload() {
    await queryClient.refetchQueries({ queryKey: ["pages", page.id] });
    setReloads((count) => count + 1);
  }

  return <AutosavedEditor key={reloads} page={page} onReload={() => void reload()} />;
}

interface AutosavedEditorProps {
  page: Page;
  onReload: () => void;
}

function AutosavedEditor({ page, onReload }: Readonly<AutosavedEditorProps>) {
  const { status, onChange, onTitleChange } = useAutosave(page);
  const [title, setTitle] = useState(page.title);
  return (
    <>
      <input
        className="page-title"
        aria-label="Sayfa başlığı"
        placeholder="Adsız"
        maxLength={TITLE_MAX_LENGTH}
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          onTitleChange(event.target.value);
        }}
      />
      <div className="editor-status">
        <span>İndeks: {INDEX_LABELS[page.index_status]}</span>
        <span role="status">{SAVE_LABELS[status]}</span>
      </div>
      {status === "conflict" && (
        <div role="alert" className="editor-conflict">
          <p>
            Bu sayfa başka bir yerde değiştirildi; son değişikliklerin kaydedilmedi. Yenilersen
            sayfanın güncel hâli yüklenir ve buradaki kaydedilmemiş değişiklikler kaybolur.
          </p>
          <button type="button" onClick={onReload}>
            Sayfayı yenile
          </button>
        </div>
      )}
      <PageEditor initialContent={page.content as EditorBlocks} onChange={onChange} />
    </>
  );
}
