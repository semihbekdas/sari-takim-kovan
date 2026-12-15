import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../../api/client";
import { updatePage, type Page } from "../../api/pages";
import { PAGE_TREE_KEY } from "../pages/groupPages";

/** Yazma durduktan sonra kaydetmeden önce beklenen süre (ADR-007, AC-04.1). */
export const AUTOSAVE_DELAY_MS = 1000;

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "conflict" | "error";

/**
 * Otomatik kaydetme: Başlık ya da içerik her değiştiğinde sayaç yeniden başlar; yazma 1 sn durunca
 * ikisi birlikte tek `PUT` ile gönderilir. Aynı anda tek kayıt yapılır: kayıt sürerken gelen
 * değişiklik, kayıt bitince yeni sürümle gönderilir (yoksa kendi eski sürümümüzle 409 alırdık).
 * 409 gelirse kaydetme durur; içerik sessizce ezilmez (AC-04.3), kullanıcı sayfayı yenilemeye
 * karar verir. Sayfadan 1 sn dolmadan çıkılırsa bekleyen değişiklik hemen gönderilir (#61).
 * Başka bir hatada değişiklik "gönderilmedi" sayılır ve sonraki fırsatta yeniden denenir.
 */
export function useAutosave(page: Page) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SaveStatus>("idle");
  const version = useRef(page.version);
  const title = useRef(page.title);
  const content = useRef(page.content);
  const savedTitle = useRef(page.title);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saving = useRef(false);
  const stopped = useRef(false);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (saving.current) {
      return; // süren kayıt bitince döngü yeni değişikliği de gönderir
    }
    saving.current = true;
    while (dirty.current && !stopped.current) {
      dirty.current = false;
      setStatus("saving");
      try {
        const update = { title: title.current, content: content.current, version: version.current };
        const saved = await updatePage(page.id, update);
        version.current = saved.version;
        queryClient.setQueryData(["pages", page.id], saved);
        if (saved.title !== savedTitle.current) {
          // Yeni başlık sol menüde de görünsün; breadcrumb yukarıdaki önbellekten güncellenir.
          savedTitle.current = saved.title;
          await queryClient.invalidateQueries({ queryKey: PAGE_TREE_KEY });
        }
        setStatus(dirty.current ? "pending" : "saved");
      } catch (error) {
        stopped.current = error instanceof ApiError && error.status === 409;
        // Ağ ya da sunucu hatasında değişiklik kaybolmaz: sonraki yazmada ya da sayfadan
        // çıkarken yeniden gönderilir. 409'da kayıt bilerek durur (AC-04.3).
        dirty.current = !stopped.current;
        setStatus(stopped.current ? "conflict" : "error");
        break;
      }
    }
    saving.current = false;
  }, [page.id, queryClient]);

  const schedule = useCallback(() => {
    if (stopped.current) {
      return;
    }
    dirty.current = true;
    setStatus("pending");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), AUTOSAVE_DELAY_MS);
  }, [save]);

  const onChange = useCallback(
    (blocks: unknown[]) => {
      content.current = blocks;
      schedule();
    },
    [schedule],
  );

  const onTitleChange = useCallback(
    (value: string) => {
      title.current = value;
      schedule();
    },
    [schedule],
  );

  // Bileşen kaldırılırken (başka sayfaya geçiş) bekleyen değişiklik beklemeden gönderilir;
  // değişiklik yoksa ya da 409 alındıysa `save` hiçbir şey göndermez.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);
  useEffect(() => () => void saveRef.current(), []);

  return { status, onChange, onTitleChange };
}
