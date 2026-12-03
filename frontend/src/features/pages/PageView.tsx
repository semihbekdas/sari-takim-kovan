import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { ApiError } from "../../api/client";
import { getPage, type Page } from "../../api/pages";
import { EditorPanel } from "../editor/EditorPanel";
import { DeletePageButton } from "./DeletePageButton";

/** Açık sayfa: üstte breadcrumb ve silme düğmesi, altında düzenlenebilir başlık ve editör (US-03, US-04, US-06). */
export function PageView() {
  const { pageId = "" } = useParams();
  const page = useQuery({
    queryKey: ["pages", pageId],
    queryFn: ({ signal }) => getPage(pageId, signal),
  });

  if (page.isPending) {
    return <p>Sayfa yükleniyor…</p>;
  }
  if (page.isError) {
    // Başkasının sayfası da 404 döner (R-04); kullanıcıya aynı mesaj gösterilir.
    const notFound = page.error instanceof ApiError && page.error.status === 404;
    return <p>{notFound ? "Bu sayfa bulunamadı." : "Sayfa yüklenemedi."}</p>;
  }
  return (
    <article>
      <header className="page-header">
        <Breadcrumbs page={page.data} />
        <DeletePageButton key={page.data.id} page={page.data} />
      </header>
      <EditorPanel key={page.data.id} page={page.data} />
    </article>
  );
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
