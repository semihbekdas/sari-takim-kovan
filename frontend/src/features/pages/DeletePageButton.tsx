import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { deletePage, type Page } from "../../api/pages";
import { PAGE_TREE_KEY } from "./groupPages";

/**
 * "Sayfayı sil" düğmesi ve onay kutusu (AC-06.1). Onaylanınca sayfa ve alt sayfaları silinir,
 * sol menü yenilenir ve kullanıcı üst sayfaya (yoksa ana sayfaya) götürülür.
 */
export function DeletePageButton({ page }: Readonly<{ page: Page }>) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  // Onay açılınca odak "Vazgeç"e, kapanınca "Sayfayı sil"e geçer; klavye ve ekran okuyucu
  // kullanıcısı nerede olduğunu kaybetmez (F12). İlk çizimde odak taşınmaz.
  const cancelButton = useRef<HTMLButtonElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  useEffect(() => {
    if (confirming) {
      opened.current = true;
      cancelButton.current?.focus();
    } else if (opened.current) {
      deleteButton.current?.focus();
    }
  }, [confirming]);
  const remove = useMutation({
    mutationFn: () => deletePage(page.id),
    onSuccess: async () => {
      // Önce sayfadan çıkılır; yoksa açık sayfa kendini yeniden çekmeye çalışıp 404 gösterirdi.
      const parent = page.breadcrumbs.at(-1);
      await navigate(parent === undefined ? "/" : `/pages/${parent.id}`);
      queryClient.removeQueries({ queryKey: ["pages", page.id] });
      await queryClient.invalidateQueries({ queryKey: PAGE_TREE_KEY });
    },
  });

  if (!confirming) {
    return (
      <button
        ref={deleteButton}
        type="button"
        className="page-delete"
        onClick={() => setConfirming(true)}
      >
        Sayfayı sil
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-labelledby="page-delete-question" className="page-delete__confirm">
      <p id="page-delete-question">“{page.title}” ve bütün alt sayfaları silinecek. Emin misin?</p>
      <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()}>
        Sil
      </button>
      <button
        ref={cancelButton}
        type="button"
        disabled={remove.isPending}
        onClick={() => setConfirming(false)}
      >
        Vazgeç
      </button>
      {remove.isError && <p role="alert">Sayfa silinemedi.</p>}
    </div>
  );
}
