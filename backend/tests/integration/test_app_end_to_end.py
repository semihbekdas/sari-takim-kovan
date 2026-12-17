"""Uygulamanın tamamı: `create_app`'in kurduğu zincir gerçek PostgreSQL ve Qdrant ile çalışır.

Diğer testler servisleri tek tek ya da sahte parçalarla dener; parçaların doğru ayarlarla
birbirine bağlandığını (eşik, kullanıcı filtresi, indeksleme döngüsü) yalnızca bu test görür.
Yapay zeka sahtedir: embedding kelime eşleştirir, sohbet modeli hep aynı cevabı verir.
"""

import time
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from testcontainers.community.qdrant import QdrantContainer

from kovan.application.prompting import NOT_FOUND_ANSWER
from kovan.main import create_app
from tests.fakes import make_test_settings
from tests.integration.containers import QDRANT_IMAGE, require_docker

pytestmark = pytest.mark.integration

API = "/api/v1"
INDEX_TIMEOUT_SECONDS = 30


@pytest.fixture
def full_app(postgres_url: str, clean_users: Engine) -> Iterator[FastAPI]:
    require_docker()
    with QdrantContainer(QDRANT_IMAGE) as qdrant:
        yield create_app(
            make_test_settings(
                database_url=postgres_url,
                qdrant_url=f"http://{qdrant.rest_host_address}",
                indexing_enabled=True,
                index_settle_seconds=1,
            )
        )


def sign_up(app: FastAPI, name: str) -> TestClient:
    client = TestClient(app)
    account = {"email": f"{name}@ornek.com", "password": "gizli-sifre"}
    assert client.post(f"{API}/auth/register", json={**account, "display_name": name}).is_success
    assert client.post(f"{API}/auth/login", json=account).is_success
    return client


def create_page(client: TestClient, title: str, text: str) -> str:
    content = [{"type": "paragraph", "content": [{"type": "text", "text": text}]}]
    response = client.post(f"{API}/pages", json={"title": title, "content": content})
    assert response.status_code == 201
    page_id: str = response.json()["id"]
    return page_id


def wait_until_indexed(client: TestClient, page_id: str) -> None:
    deadline = time.monotonic() + INDEX_TIMEOUT_SECONDS
    while client.get(f"{API}/pages/{page_id}").json()["index_status"] != "INDEXED":
        assert time.monotonic() < deadline, "Sayfa zamanında indekslenmedi."
        time.sleep(0.1)


def found_pages(client: TestClient, query: str) -> list[str]:
    items: list[dict[str, Any]] = client.get(f"{API}/search", params={"q": query}).json()["items"]
    return [item["page_id"] for item in items]


def ask(client: TestClient, question: str) -> dict[str, Any]:
    response = client.post(f"{API}/chat", json={"question": question})
    assert response.status_code == 200
    answer: dict[str, Any] = response.json()
    return answer


@pytest.mark.ac("AC-10.2")
@pytest.mark.ac("AC-10.4")
@pytest.mark.ac("AC-11.1")
@pytest.mark.ac("AC-11.2")
def test_pages_are_indexed_searched_and_cited_only_for_their_owner(full_app: FastAPI) -> None:
    ayse, mehmet = sign_up(full_app, "ayse"), sign_up(full_app, "mehmet")
    ayse_page = create_page(ayse, "Servis", "motor yağı ekim ayında yenilendi")
    mehmet_page = create_page(mehmet, "Servis", "motor yağı mart ayında yenilendi")

    with TestClient(full_app):  # uygulama açılır, indeksleme döngüsü başlar
        wait_until_indexed(ayse, ayse_page)
        wait_until_indexed(mehmet, mehmet_page)

        assert found_pages(ayse, "motor yağı") == [ayse_page]
        assert found_pages(mehmet, "motor yağı") == [mehmet_page]
        answer = ask(ayse, "motor yağı ne zaman yenilendi")
        assert [citation["page_id"] for citation in answer["citations"]] == [ayse_page]
        assert ask(ayse, "galaksiler nasıl oluşur")["answer"] == NOT_FOUND_ANSWER

        assert ayse.delete(f"{API}/pages/{ayse_page}").status_code == 204
        assert found_pages(ayse, "motor yağı") == []
