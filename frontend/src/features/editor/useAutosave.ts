import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../../api/client";
import { updatePage, type Page } from "../../api/pages";
import { invalidateSessionOn401 } from "../auth/session";
import { PAGE_TREE_KEY } from "../pages/groupPages";

/** Yazma durduktan sonra kaydetmeden önce beklenen süre (ADR-007, AC-04.1). */
export const AUTOSAVE_DELAY_MS = 1000;

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "conflict" | "error";

/** Açık editörlerin "bekleyen değişikliği hemen gönder ve bitmesini bekle" işlevleri. */
const flushers = new Set<() => Promise<void>>();

/**
 * Bekleyen bütün değişiklikleri hemen gönderir ve kayıtların bitmesini bekler. Çıkış yapmadan
 * önce çağrılır; yoksa son değişiklik oturum kapandıktan sonra gönderilip kaybolurdu (#100, F9).
 */
export async function flushPendingSaves(): Promise<void> {
  await Promise.all([...flushers].map((flush) => flush()));
}

/**
 * Otomatik kaydetme: Başlık ya da içerik her değiştiğinde sayaç yeniden başlar; yazma 1 sn durunca
 * ikisi birlikte tek `PUT` ile gönderilir. Aynı anda tek kayıt yapılır: kayıt sürerken gelen
 * değişiklik, kayıt bitince yeni sürümle gönderilir (yoksa kendi eski sürümümüzle 409 alırdık).
 * 409 gelirse kaydetme durur; içerik sessizce ezilmez (AC-04.3), kullanıcı sayfayı yenilemeye
 * karar verir. Sayfadan 1 sn dolmadan çıkılırsa bekleyen değişiklik hemen gönderilir (#61); sekme
 * kapanıyor ya da yenileniyorsa tarayıcı ayrıca kullanıcıya sorar (#133).
 * Başka bir hatada değişiklik "gönderilmedi" sayılır ve sayfa açık kaldıkça bir sonraki yazmada
 * yeniden denenir. Sayfadan çıkarken yapılan son deneme de başarısız olursa (ör. backend kapalı)
 * değişiklik kaybolur; bu bilinen bir sınırdır (architecture.md § 6, #102 U8).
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
  const finished = useRef<Promise<void>>(Promise.resolve());

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (saving.current) {
      return; // süren kayıt bitince döngü yeni değişikliği de gönderir
    }
    saving.current = true;
    let finish: (() => void) | undefined;
    finished.current = new Promise<void>((resolve) => {
      finish = resolve;
    });
    while (dirty.current && !stopped.current) {
      dirty.current = false;
      setStatus("saving");
      try {
        const update = { title: title.current, content: content.current, version: version.current };
        const saved = await updatePage(page.id, update);
        version.current = saved.version;
        // Kayıttan önce başlamış bir yeniden okuma (ör. indeks durumu, U3) sonra biterse
        // önbelleğe eski sürümü yazmasın (#133).
        await queryClient.cancelQueries({ queryKey: ["pages", page.id] });
        queryClient.setQueryData(["pages", page.id], saved);
        if (saved.title !== savedTitle.current) {
          // Yeni başlık sol menüde de görünsün; breadcrumb yukarıdaki önbellekten güncellenir.
          savedTitle.current = saved.title;
          await queryClient.invalidateQueries({ queryKey: PAGE_TREE_KEY });
        }
        setStatus(dirty.current ? "pending" : "saved");
      } catch (error) {
        stopped.current = error instanceof ApiError && error.status === 409;
        // Ağ ya da sunucu hatasında değişiklik "gönderilmedi" kalır ve sonraki yazmada ya da
        // sayfadan çıkarken bir kez daha denenir; o deneme de başarısız olursa kaybolur (U8).
        // 409'da kayıt bilerek durur (AC-04.3).
        dirty.current = !stopped.current;
        setStatus(stopped.current ? "conflict" : "error");
        // `updatePage` doğrudan çağrıldığı için MutationCache'in 401 işleyicisi burada çalışmaz;
        // oturum düştüyse kullanıcı giriş ekranına gönderilsin (AC-02.4, #103 F2).
        invalidateSessionOn401(queryClient, error);
        break;
      }
    }
    saving.current = false;
    finish?.();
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
  // F5'te ya da sekme kapanırken bileşen kaldırılmaz. Kaydedilmemiş değişiklik varsa hemen
  // gönderilir ve tarayıcı "çıkmak istiyor musun?" diye sorar. Süren bir kayıt varsa yeni
  // değişiklik onun bitmesini bekler; soru bu süreyi de kazandırır. 409'da sorulmaz; kullanıcı
  // değişikliklerin kaydedilmediğini uyarıdan zaten biliyor.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty.current || saving.current) {
        event.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);
  useEffect(() => {
    const flush = async () => {
      await saveRef.current();
      await finished.current; // süren bir kayıt varsa onun da bitmesi beklenir
    };
    flushers.add(flush);
    return () => {
      flushers.delete(flush);
    };
  }, []);

  return { status, onChange, onTitleChange };
}
