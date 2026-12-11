import { useContext } from "react";
import { Link } from "react-router";

import { PageTitlesContext } from "./pageTitles";

/** Editördeki `@` bağlantısı: hedef sayfanın güncel başlığı; tıklanınca o sayfa açılır (AC-07.2). */
export function PageMentionLink({ pageId }: Readonly<{ pageId: string }>) {
  const titles = useContext(PageTitlesContext);
  if (titles === null) {
    return <span className="page-mention">@…</span>;
  }
  const title = titles.get(pageId);
  if (title === undefined) {
    // Ağaçta yok: silinmiş ya da başkasının sayfası. Başlığı gösterilmez, tıklanınca açılmaz
    // (AC-07.3); böylece başka kullanıcının sayfası hakkında bilgi de sızmaz.
    return <span className="page-mention page-mention--deleted">silinmiş sayfa</span>;
  }
  return (
    <Link to={`/pages/${pageId}`} className="page-mention">
      @{title}
    </Link>
  );
}
