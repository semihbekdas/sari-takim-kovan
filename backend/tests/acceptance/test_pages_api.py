"""Sayfa oluşturma, görüntüleme, kaydetme, ağaç ve silme kabul testleri (US-03…US-06; #9, #52).

Her test iki depoyla çalışır:
- `postgres`: Gerçek PostgreSQL ve gerçek oturum (entegrasyon, Docker gerekir). `clean_users`
  kullanıcıları (ve CASCADE ile sayfaları) siler.
- `memory`: Bellek içi kullanıcı ve sayfa depoları (`tests/fakes.py`). Docker olmadan da API'nin
  bütün sayfa senaryoları ve servis mantığı sınanır.
"""

from collections.abc import Iterator
from dataclasses import replace
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from kovan.application.auth_service import AuthService
from kovan.application.page_service import PageService
from kovan.main import create_app
from tests.fakes import (
    FakePasswordHasher,
    FakeSessionTokenService,
    InMemoryPageTransactions,
    InMemoryUserRepository,
    make_test_settings,
)

PAGES_URL = "/api/v1/pages"
PASSWORD = "gizli-sifre"
PARAGRAPH = [{"type": "paragraph", "content": [{"type": "text", "text": "Merhaba"}]}]
MISSING_ID = "00000000-0000-0000-0000-000000000000"


def logged_in_client(app: FastAPI, email: str) -> TestClient:
    client = TestClient(app, raise_server_exceptions=False)
    body = {"email": email, "password": PASSWORD}
    client.post("/api/v1/auth/register", json={**body, "display_name": "Test"})
    assert client.post("/api/v1/auth/login", json=body).status_code == 204
    return client


@pytest.fixture(params=[pytest.param("postgres", marks=pytest.mark.integration), "memory"])
def app(request: pytest.FixtureRequest) -> FastAPI:
    if request.param == "postgres":
        request.getfixturevalue("clean_users")
        return create_app(make_test_settings(database_url=request.getfixturevalue("postgres_url")))
    app = create_app(make_test_settings())
    app.state.container = replace(
        app.state.container,
        auth=AuthService(InMemoryUserRepository(), FakePasswordHasher(), FakeSessionTokenService()),
        pages=PageService(InMemoryPageTransactions()),
    )
    return app


@pytest.fixture
def ayse(app: FastAPI) -> Iterator[TestClient]:
    with logged_in_client(app, "ayse@ornek.com") as client:
        yield client


@pytest.fixture
def mehmet(app: FastAPI) -> Iterator[TestClient]:
    with logged_in_client(app, "mehmet@ornek.com") as client:
        yield client


def create(client: TestClient, **body: Any) -> dict[str, Any]:
    response = client.post(PAGES_URL, json=body)
    assert response.status_code == 201
    return dict(response.json())


@pytest.mark.ac("AC-03.1")
def test_create_page_without_title_gets_default_title(ayse: TestClient) -> None:
    page = create(ayse)

    assert page["title"] == "Adsız"
    assert page["content"] == []
    assert page["version"] == 1
    assert page["index_status"] == "PENDING"
    assert page["parent_id"] is None
    assert page["breadcrumbs"] == []


@pytest.mark.ac("AC-03.2")
def test_create_page_with_title_longer_than_200_returns_422(ayse: TestClient) -> None:
    response = ayse.post(PAGES_URL, json={"title": "a" * 201})

    assert response.status_code == 422
    assert response.json()["error"]["rule"] == "R-03"


@pytest.mark.ac("AC-03.3")
@pytest.mark.ac("AC-05.2")
def test_get_own_page_returns_content_version_status_breadcrumbs(ayse: TestClient) -> None:
    root = create(ayse, title="Dersler")
    child = create(ayse, title="Veritabanı", parent_id=root["id"])
    page = create(ayse, title="Normalizasyon", parent_id=child["id"], content=PARAGRAPH)

    response = ayse.get(f"{PAGES_URL}/{page['id']}")

    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Normalizasyon"
    assert body["content"] == PARAGRAPH
    assert (body["version"], body["index_status"]) == (1, "PENDING")
    assert [crumb["title"] for crumb in body["breadcrumbs"]] == ["Dersler", "Veritabanı"]


@pytest.mark.ac("AC-03.4")
def test_get_other_users_page_returns_404(ayse: TestClient, mehmet: TestClient) -> None:
    page = create(ayse, title="Gizli not")

    other = mehmet.get(f"{PAGES_URL}/{page['id']}")
    missing = mehmet.get(f"{PAGES_URL}/{MISSING_ID}")

    assert other.status_code == missing.status_code == 404
    # Başkasının sayfası ile hiç olmayan sayfa aynı yanıtı alır: varlığı belli olmaz.
    assert other.json()["error"]["code"] == missing.json()["error"]["code"] == "PAGE_NOT_FOUND"
    assert "Gizli not" not in other.text


@pytest.mark.ac("AC-05.3")
def test_create_page_under_other_users_parent_returns_404(
    ayse: TestClient, mehmet: TestClient
) -> None:
    parent = create(ayse, title="Dersler")

    response = mehmet.post(PAGES_URL, json={"title": "Alt", "parent_id": parent["id"]})

    assert response.status_code == 404


@pytest.mark.ac("AC-04.2")
@pytest.mark.ac("AC-04.5")
def test_update_increments_version_and_keeps_new_content(ayse: TestClient) -> None:
    page = create(ayse, title="Taslak")
    url = f"{PAGES_URL}/{page['id']}"

    response = ayse.put(url, json={"title": "Son hali", "content": PARAGRAPH, "version": 1})

    assert response.status_code == 200
    assert response.json()["version"] == 2
    assert response.json()["index_status"] == "PENDING"
    saved = ayse.get(url).json()
    assert (saved["title"], saved["content"], saved["version"]) == ("Son hali", PARAGRAPH, 2)


def _text(value: str) -> dict[str, Any]:
    return {"type": "text", "text": value, "styles": {}}


# AC-04.2'deki bütün blok türleri (editörün sunduğu türlerle aynı, ADR-007).
ALL_BLOCK_TYPES: list[dict[str, Any]] = [
    {"type": "heading", "props": {"level": 2}, "content": [_text("Normal formlar")]},
    {"type": "paragraph", "content": [_text("3NF'de geçişli bağımlılık yoktur.")]},
    {"type": "bulletListItem", "content": [_text("1NF")], "children": []},
    {"type": "numberedListItem", "content": [_text("2NF")]},
    {"type": "checkListItem", "props": {"checked": True}, "content": [_text("Örnek çöz")]},
    {"type": "codeBlock", "props": {"language": "sql"}, "content": [_text("SELECT 1;")]},
    {"type": "quote", "content": [_text("Her nitelik anahtara bağlı olmalı.")]},
]


@pytest.mark.ac("AC-04.2")
def test_every_allowed_block_type_is_saved_and_read_back_unchanged(ayse: TestClient) -> None:
    page = create(ayse, title="Veritabanı")
    url = f"{PAGES_URL}/{page['id']}"

    response = ayse.put(url, json={"title": "Veritabanı", "content": ALL_BLOCK_TYPES, "version": 1})

    assert response.status_code == 200
    assert ayse.get(url).json()["content"] == ALL_BLOCK_TYPES


@pytest.mark.ac("AC-04.3")
def test_update_with_stale_version_returns_409_and_keeps_content(ayse: TestClient) -> None:
    page = create(ayse, title="Taslak")
    url = f"{PAGES_URL}/{page['id']}"
    ayse.put(url, json={"title": "Sekme 1", "content": PARAGRAPH, "version": 1})

    response = ayse.put(url, json={"title": "Sekme 2", "content": [], "version": 1})

    assert response.status_code == 409
    error = response.json()["error"]
    assert (error["code"], error["rule"]) == ("VERSION_CONFLICT", "R-07")
    assert ayse.get(url).json()["title"] == "Sekme 1"


@pytest.mark.ac("AC-04.4")
def test_update_with_disallowed_block_type_returns_422(ayse: TestClient) -> None:
    page = create(ayse)

    response = ayse.put(
        f"{PAGES_URL}/{page['id']}",
        json={"title": "Tablo", "content": [{"type": "table"}], "version": 1},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "CONTENT_INVALID"


@pytest.mark.parametrize(
    ("raw_body", "code"),
    [
        ('{"title": "\\ud800"}', "TITLE_INVALID"),
        ('{"title": "Not\\u0000"}', "TITLE_INVALID"),
        (
            '{"content": [{"type": "quote", "content": [{"type": "text", "text": "\\u0000"}]}]}',
            "CONTENT_INVALID",
        ),
        ('{"content": [{"type": "paragraph", "props": {"textColor": NaN}}]}', "CONTENT_INVALID"),
        # Hata mesajında tür adı geçtiği için yanıt yazılırken de düşmemeli (#103, Ö2).
        ('{"content": [{"type": "\\ud800"}]}', "CONTENT_INVALID"),
        # `urlsplit` köşeli parantezde ValueError fırlatıyordu (#103, Ö1).
        (
            '{"content": [{"type": "paragraph", "content": '
            '[{"type": "link", "href": "http://[sunucu-adresi]/api"}]}]}',
            "CONTENT_INVALID",
        ),
    ],
    ids=[
        "baslikta-surrogate",
        "baslikta-nul",
        "metinde-nul",
        "props-nan",
        "blok-turunde-surrogate",
        "koseli-parantezli-baglanti",
    ],
)
def test_create_page_with_unstorable_values_returns_422(
    ayse: TestClient, raw_body: str, code: str
) -> None:
    response = ayse.post(PAGES_URL, content=raw_body, headers={"content-type": "application/json"})

    assert response.status_code == 422
    assert response.json()["error"]["code"] == code


def test_other_user_cannot_update_the_page(ayse: TestClient, mehmet: TestClient) -> None:
    page = create(ayse, title="Ayşe'nin")

    response = mehmet.put(
        f"{PAGES_URL}/{page['id']}", json={"title": "Ele geçirildi", "content": [], "version": 1}
    )

    assert response.status_code == 404
    assert ayse.get(f"{PAGES_URL}/{page['id']}").json()["title"] == "Ayşe'nin"


@pytest.mark.ac("AC-05.1")
def test_tree_shows_child_under_parent_and_hides_other_users_pages(
    ayse: TestClient, mehmet: TestClient
) -> None:
    parent = create(ayse, title="Dersler")
    child = create(ayse, title="Veritabanı", parent_id=parent["id"])
    create(mehmet, title="Mehmet'in notu")

    response = ayse.get(f"{PAGES_URL}/tree")

    assert response.status_code == 200
    assert response.json() == [
        {"id": parent["id"], "parent_id": None, "title": "Dersler", "has_children": True},
        {
            "id": child["id"],
            "parent_id": parent["id"],
            "title": "Veritabanı",
            "has_children": False,
        },
    ]


@pytest.mark.ac("AC-06.1")
def test_delete_hides_page_and_subpages_everywhere(ayse: TestClient) -> None:
    parent = create(ayse, title="Dersler")
    child = create(ayse, title="Veritabanı", parent_id=parent["id"])
    kept = create(ayse, title="Kalan")

    response = ayse.delete(f"{PAGES_URL}/{parent['id']}")

    assert response.status_code == 204
    assert ayse.get(f"{PAGES_URL}/{parent['id']}").status_code == 404
    assert ayse.get(f"{PAGES_URL}/{child['id']}").status_code == 404
    assert [node["id"] for node in ayse.get(f"{PAGES_URL}/tree").json()] == [kept["id"]]
    assert ayse.delete(f"{PAGES_URL}/{parent['id']}").status_code == 404  # ikinci kez silinmez


def test_other_user_cannot_delete_the_page(ayse: TestClient, mehmet: TestClient) -> None:
    page = create(ayse, title="Ayşe'nin")

    assert mehmet.delete(f"{PAGES_URL}/{page['id']}").status_code == 404
    assert mehmet.delete(f"{PAGES_URL}/{MISSING_ID}").status_code == 404
    assert ayse.get(f"{PAGES_URL}/{page['id']}").status_code == 200


@pytest.mark.ac("AC-02.4")
def test_pages_without_session_return_401(app: FastAPI) -> None:
    with TestClient(app, raise_server_exceptions=False) as anonymous:
        assert anonymous.post(PAGES_URL, json={}).status_code == 401
        assert anonymous.get(f"{PAGES_URL}/{MISSING_ID}").status_code == 401
        assert anonymous.get(f"{PAGES_URL}/tree").status_code == 401
        assert anonymous.delete(f"{PAGES_URL}/{MISSING_ID}").status_code == 401
