import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../../api/client";
import { updatePage, type Page } from "../../api/pages";

/** Yazma durduktan sonra kaydetmeden önce beklenen süre (ADR-007, AC-04.1). */
export const AUTOSAVE_DELAY_MS = 1000;

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "conflict" | "error";

/**
 * Otomatik kaydetme: Her değişiklikte sayaç yeniden başlar; yazma 1 sn durunca `PUT` gönderilir.
 * Aynı anda tek kayıt yapılır: kayıt sürerken gelen değişiklik, kayıt bitince yeni sürümle
 * gönderilir (yoksa kendi eski sürümümüzle 409 alırdık). 409 gelirse kaydetme durur; içerik
 * sessizce ezilmez (AC-04.3), kullanıcı sayfayı yenilemeye karar verir.
 */
export function useAutosave(page: Page) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SaveStatus>("idle");
  const version = useRef(page.version);
  const latest = useRef<unknown[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saving = useRef(false);
  const stopped = useRef(false);

  const save = useCallback(async () => {
    if (saving.current) {
      return; // süren kayıt bitince döngü yeni içeriği de gönderir
    }
    saving.current = true;
    while (latest.current !== null && !stopped.current) {
      const content = latest.current;
      latest.current = null;
      setStatus("saving");
      try {
        const update = { title: page.title, content, version: version.current };
        const saved = await updatePage(page.id, update);
        version.current = saved.version;
        queryClient.setQueryData(["pages", page.id], saved);
        setStatus(latest.current === null ? "saved" : "pending");
      } catch (error) {
        stopped.current = error instanceof ApiError && error.status === 409;
        setStatus(stopped.current ? "conflict" : "error");
        break;
      }
    }
    saving.current = false;
  }, [page.id, page.title, queryClient]);

  const onChange = useCallback(
    (content: unknown[]) => {
      if (stopped.current) {
        return;
      }
      latest.current = content;
      setStatus("pending");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void save(), AUTOSAVE_DELAY_MS);
    },
    [save],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return { status, onChange };
}
