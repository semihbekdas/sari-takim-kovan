"""Demo hesabı: değerlendirme setinin kurgusal sayfalarını çalışan uygulamaya yükler (#101).

Sunum ve elle deneme içindir; uygulamanın parçası değildir. Sayfalar veritabanına doğrudan değil,
uygulamanın API'si üzerinden yazılır; böylece aynı doğrulamalardan ve indekslemeden geçerler.
Betik tekrar çalıştırılabilir: hesap varsa giriş yapılır, aynı başlıklı sayfalar atlanır.

Şifre DEMO_PASSWORD ortam değişkeninden ya da terminalden okunur; komut satırına yazılmaz,
çünkü orada komut geçmişinde kalırdı.

Kullanım (backend çalışırken):
    uv run --project backend python eval/seed_demo.py --email demo@ornek.com
"""

import argparse
import getpass
import http.cookiejar
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

from compare_embeddings import EVAL_DIR, split_markdown

DATASET_DIR = EVAL_DIR / "dataset"
# Her üyenin kurgusal sayfaları, sol menüde kendi üst sayfasının altında toplanır.
PARENT_TITLES = {
    "semih": "Kişisel Notlar",
    "ozlem": "Araştırma Notları",
    "umut": "Elektronik Notları",
}
_INLINE = re.compile(r"\*\*(.+?)\*\*|`([^`]+)`")

Block = dict[str, Any]


def to_inline(text: str) -> list[Block]:
    """Satır içi Markdown'ı (kalın ve kod) BlockNote metin parçalarına çevirir."""
    items: list[Block] = []
    position = 0
    for match in _INLINE.finditer(text):
        if match.start() > position:
            items.append(_styled(text[position : match.start()]))
        bold, code = match.group(1), match.group(2)
        items.append(_styled(bold, bold=True) if bold is not None else _styled(code, code=True))
        position = match.end()
    if position < len(text):
        items.append(_styled(text[position:]))
    return items


def _styled(text: str, **styles: bool) -> Block:
    return {"type": "text", "text": text, "styles": styles}


def to_blocks(title: str, sections: list[tuple[str, str]]) -> list[Block]:
    """Sayfanın bölümlerini editörün bloklarına çevirir: başlık, paragraf ve madde."""
    blocks: list[Block] = []
    for heading, body in sections:
        if heading != title:  # sayfa başlığı zaten başlık alanında
            blocks.append({"type": "heading", "props": {"level": 2}, "content": to_inline(heading)})
        blocks.extend(_body_blocks(body))
    return blocks


def _body_blocks(body: str) -> list[Block]:
    """Bölüm metnini ayırır: "- " satırları madde, art arda gelen öteki satırlar tek paragraf."""
    blocks: list[Block] = []
    paragraph: list[str] = []
    for line in [*body.splitlines(), ""]:  # sondaki boş satır son paragrafı da kapatır
        is_item = line.startswith("- ")
        if line.strip() and not is_item:
            paragraph.append(line.strip())
            continue
        if paragraph:
            blocks.append({"type": "paragraph", "content": to_inline(" ".join(paragraph))})
            paragraph = []
        if is_item:
            blocks.append({"type": "bulletListItem", "content": to_inline(line[2:])})
    return blocks


class Api:
    """Oturum çerezini taşıyan küçük istemci (yalnızca standart kütüphane)."""

    def __init__(self, base_url: str) -> None:
        self._base_url = base_url.rstrip("/")
        cookies = http.cookiejar.CookieJar()
        self._opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookies))

    def call(self, method: str, path: str, body: Block | None = None) -> Any:
        request = urllib.request.Request(  # noqa: S310 (adres kullanıcının verdiği yerel sunucu)
            self._base_url + path,
            method=method,
            data=None if body is None else json.dumps(body).encode(),
            headers={"Content-Type": "application/json"},
        )
        with self._opener.open(request) as response:  # noqa: S310
            raw = response.read()
        return json.loads(raw) if raw else None


def sign_in(api: Api, *, email: str, password: str) -> None:
    """Hesabı açar (varsa atlar) ve giriş yapar."""
    registration = {"email": email, "password": password, "display_name": "Demo"}
    try:
        api.call("POST", "/auth/register", registration)
        print(f"Hesap açıldı: {email}")
    except urllib.error.HTTPError as error:
        if error.code != 409:
            raise
        print(f"Hesap zaten var, giriş yapılıyor: {email}")
    api.call("POST", "/auth/login", {"email": email, "password": password, "remember_me": False})


def seed(api: Api, dataset_dir: Path) -> int:
    """Eksik sayfaları oluşturur; eklenen sayfa sayısını döner."""
    tree = {node["title"]: node["id"] for node in api.call("GET", "/pages/tree")}
    created = 0
    for owner, parent_title in PARENT_TITLES.items():
        if parent_title not in tree:
            tree[parent_title] = api.call("POST", "/pages", {"title": parent_title})["id"]
            created += 1
        for path in sorted((dataset_dir / owner).glob("*.md")):
            title, sections = split_markdown(path.read_text(encoding="utf-8"))
            if title in tree:
                continue
            page = {
                "title": title,
                "parent_id": tree[parent_title],
                "content": to_blocks(title, sections),
            }
            tree[title] = api.call("POST", "/pages", page)["id"]
            created += 1
            print(f"Eklendi: {parent_title} › {title}")
    return created


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--email", default="demo@ornek.com")
    parser.add_argument("--base-url", default="http://localhost:8000/api/v1")
    args = parser.parse_args()
    password = os.environ.get("DEMO_PASSWORD") or getpass.getpass("Demo hesabının şifresi: ")

    api = Api(args.base_url)
    try:
        sign_in(api, email=args.email, password=password)
        created = seed(api, DATASET_DIR)
    except urllib.error.HTTPError as error:
        sys.exit(f"API hatası {error.code}: {error.read().decode(errors='replace')}")
    except urllib.error.URLError as error:
        sys.exit(f"Backend'e ulaşılamadı ({args.base_url}): {error.reason}")
    print(f"{created} sayfa eklendi. İndeksleme yaklaşık 20 saniye sürer.")


if __name__ == "__main__":
    main()
