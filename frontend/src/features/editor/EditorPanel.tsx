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
  // Editör sayfanın açıldığı andaki hâliyle kurulur; yenilemede sunucudaki güncel hâlle yeniden
  // kurulur (`count` değişince bileşen baştan oluşur).
  const [opened, setOpened] = useState({ page, count: 0 });

  async function reload() {
    await queryClient.refetchQueries({ queryKey: ["pages", page.id] });
    // Önbellek güncellendi ama bu bileşene gelen `page` henüz eski olabilir; güncel hâl
    // önbellekten okunur. Yoksa editör eski sürümle kurulur ve ilk kayıt yine 409 alırdı.
    const fresh = queryClient.getQueryData<Page>(["pages", page.id]) ?? page;
    setOpened((previous) => ({ page: fresh, count: previous.count + 1 }));
  }

  return (
    <AutosavedEditor
      key={opened.count}
      page={opened.page}
      indexStatus={page.index_status}
      onReload={() => void reload()}
    />
  );
}

interface AutosavedEditorProps {
  page: Page;
  indexStatus: Page["index_status"];
  onReload: () => void;
}

function AutosavedEditor({ page, indexStatus, onReload }: Readonly<AutosavedEditorProps>) {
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
        <span>İndeks: {INDEX_LABELS[indexStatus]}</span>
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
