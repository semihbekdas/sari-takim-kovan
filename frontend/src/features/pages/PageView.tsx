import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { ApiError } from "../../api/client";
import { getPage, type Page } from "../../api/pages";
import { EditorPanel } from "../editor/EditorPanel";
import { DeletePageButton } from "./DeletePageButton";

/** Sayfa kimlikleri UUID'dir; adres satırındaki başka bir değer için istek atılmaz (#100, F7). */
const PAGE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Açık sayfa: üstte breadcrumb ve silme düğmesi, altında düzenlenebilir başlık ve editör (US-03, US-04, US-06). */
export function PageView() {
  const { pageId = "" } = useParams();
  const validId = PAGE_ID.test(pageId);
  const page = useQuery({
    queryKey: ["pages", pageId],
    queryFn: ({ signal }) => getPage(pageId, signal),
    enabled: validId,
    // Önbellekteki sürüm başka sekmede değişmiş olabilir; sayfa her açılışta tazelenir (F4).
    refetchOnMount: "always",
  });

  if (!validId) {
    return <p>Bu sayfa bulunamadı.</p>;
  }
  // Veri varken arka plandaki tazeleme başarısız olsa da açık sayfa ekranda kalır (F8).
  if (page.data) {
    return (
      <article>
        <header className="page-header">
          <Breadcrumbs page={page.data} />
          <DeletePageButton key={page.data.id} page={page.data} />
        </header>
        {page.isFetchedAfterMount ? (
          <EditorPanel key={page.data.id} page={page.data} />
        ) : (
          // Editör sayfanın sürümünü açılışta alır; eski sürümle açılırsa ilk kayıt 409 alır.
          <p>Sayfa yükleniyor…</p>
        )}
      </article>
    );
  }
  if (page.isError) {
    // Başkasının sayfası da 404 döner (R-04); kullanıcıya aynı mesaj gösterilir.
    const notFound = page.error instanceof ApiError && page.error.status === 404;
    return <p>{notFound ? "Bu sayfa bulunamadı." : "Sayfa yüklenemedi."}</p>;
  }
  return <p>Sayfa yükleniyor…</p>;
}

function Breadcrumbs({ page }: Readonly<{ page: Page }>) {
  return (
    <nav aria-label="Konum" className="breadcrumbs">
      <ol>
        {page.breadcrumbs.map((crumb) => (
          <li key={crumb.id}>
            <Link to={`/pages/${crumb.id}`}>{crumb.title}</Link>
          </li>
        ))}
        <li aria-current="page">{page.title}</li>
      </ol>
    </nav>
  );
}
