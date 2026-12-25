"""Demo verisi betiği: Markdown sayfaları uygulamanın kabul ettiği bloklara çevriliyor (#101)."""

import sys
import threading
import time
from collections.abc import Iterator
from dataclasses import replace

import pytest
import uvicorn
from compare_embeddings import EVAL_DIR, split_markdown
from seed_demo import PARENT_TITLES, Api, main, sign_in, to_blocks, to_inline

from kovan.application.auth_service import AuthService
from kovan.application.page_service import PageService
from kovan.domain.content import PageContent
from kovan.main import create_app
from tests.fakes import (
    FakePasswordHasher,
    FakeSessionTokenService,
    InMemoryPageTransactions,
    InMemoryUserRepository,
    make_test_settings,
)

EMAIL = "demo@ornek.com"
PASSWORD = "gizli-sifre"


@pytest.fixture
def api_url() -> Iterator[str]:
    """Bellek içi depolarla çalışan gerçek API; betik ona HTTP ile bağlanır (Docker gerekmez)."""
    app = create_app(make_test_settings())
    app.state.container = replace(
        app.state.container,
        auth=AuthService(InMemoryUserRepository(), FakePasswordHasher(), FakeSessionTokenService()),
        pages=PageService(InMemoryPageTransactions()),
    )
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=0, log_config=None))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    while not server.started:
        assert thread.is_alive(), "sunucu açılamadı"
        time.sleep(0.01)
    port = server.servers[0].sockets[0].getsockname()[1]
    yield f"http://127.0.0.1:{port}/api/v1"
    server.should_exit = True
    thread.join()


def run_script(monkeypatch: pytest.MonkeyPatch, base_url: str, *, password: str = PASSWORD) -> None:
    monkeypatch.setenv("DEMO_PASSWORD", password)
    monkeypatch.setenv("no_proxy", "127.0.0.1")  # bilgisayarda proxy tanımlıysa araya girmesin
    monkeypatch.setattr(sys, "argv", ["seed_demo.py", "--email", EMAIL, "--base-url", base_url])
    main()


def test_bold_and_code_become_styled_text() -> None:
    assert to_inline("**1NF:** tek değer, `ORDER BY`") == [
        {"type": "text", "text": "1NF:", "styles": {"bold": True}},
        {"type": "text", "text": " tek değer, ", "styles": {}},
        {"type": "text", "text": "ORDER BY", "styles": {"code": True}},
    ]


def test_sections_become_headings_paragraphs_and_list_items() -> None:
    title, sections = split_markdown("# Çorba\n\n## Malzemeler\n\n- mercimek\n- tuz\n\nKaynat.")

    blocks = to_blocks(title, sections)

    assert [block["type"] for block in blocks] == [
        "heading",
        "bulletListItem",
        "bulletListItem",
        "paragraph",
    ]
    assert blocks[0]["content"][0]["text"] == "Malzemeler"


def test_consecutive_lines_become_one_paragraph_and_list_items_split_it() -> None:
    blocks = to_blocks("Çorba", [("Çorba", "Mercimeği yıka.\nTencereye al.\n- tuz\nKaynat.")])

    assert [(block["type"], block["content"][0]["text"]) for block in blocks] == [
        ("paragraph", "Mercimeği yıka. Tencereye al."),
        ("bulletListItem", "tuz"),
        ("paragraph", "Kaynat."),
    ]


def test_every_dataset_page_is_valid_page_content() -> None:
    # Uygulama aynı doğrulamayı yapar (R-06); geçersiz blok 422 alırdı.
    pages = sorted((EVAL_DIR / "dataset").glob("*/*.md"))
    assert {path.parent.name for path in pages} == set(PARENT_TITLES)

    for path in pages:
        title, sections = split_markdown(path.read_text(encoding="utf-8"))
        blocks = to_blocks(title, sections)
        assert blocks
        assert PageContent(blocks).blocks == blocks


def test_script_loads_every_page_once_under_its_parent(
    api_url: str, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    page_count = len(PARENT_TITLES) + len(list((EVAL_DIR / "dataset").glob("*/*.md")))

    run_script(monkeypatch, api_url)
    first = capsys.readouterr().out
    run_script(monkeypatch, api_url)
    second = capsys.readouterr().out

    assert "Hesap açıldı" in first
    assert f"{page_count} sayfa eklendi" in first
    assert "Hesap zaten var" in second
    assert "0 sayfa eklendi" in second

    api = Api(api_url)
    sign_in(api, email=EMAIL, password=PASSWORD)
    page_ids = {node["title"]: node["id"] for node in api.call("GET", "/pages/tree")}
    markdown = (EVAL_DIR / "dataset/semih/mercimek-corbasi.md").read_text(encoding="utf-8")
    title, sections = split_markdown(markdown)
    page = api.call("GET", f"/pages/{page_ids[title]}")
    assert [crumb["title"] for crumb in page["breadcrumbs"]] == [PARENT_TITLES["semih"]]
    assert page["content"] == to_blocks(title, sections)


@pytest.mark.parametrize(
    ("password", "status"), [("yanlis-sifre", 401), ("kisa", 422)], ids=["yanlış şifre", "kısa"]
)
def test_script_stops_with_the_api_error(
    api_url: str, monkeypatch: pytest.MonkeyPatch, password: str, status: int
) -> None:
    run_script(monkeypatch, api_url)

    with pytest.raises(SystemExit, match=f"API hatası {status}"):
        run_script(monkeypatch, api_url, password=password)


def test_script_explains_that_the_backend_is_not_running(monkeypatch: pytest.MonkeyPatch) -> None:
    with pytest.raises(SystemExit, match="Backend'e ulaşılamadı"):
        run_script(monkeypatch, "http://127.0.0.1:1/api/v1")
