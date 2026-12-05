"""`GET /search` kabul testleri (US-10, #54).

Oturum ve parça getirme sahtedir (Docker gerekmez). Gerçek PostgreSQL ve indekslemeyle uçtan uca
akış `tests/integration/test_search.py`'de.
"""

from collections.abc import Sequence
from datetime import UTC, datetime
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from kovan.api.deps import get_current_user, get_search_service
from kovan.application.errors import ExternalServiceError
from kovan.application.ports.retrieval import RetrievedChunk
from kovan.application.search_service import SearchService
from kovan.domain.users import User
from kovan.infrastructure.ai.errors import AI_SERVICE_MESSAGE, AI_SERVICE_UNAVAILABLE

SEARCH_URL = "/api/v1/search"
AYSE = User(
    id=uuid4(),
    email="ayse@ornek.com",
    display_name="Ayşe",
    password_hash="$t",
    created_at=datetime(2026, 12, 1, tzinfo=UTC),
)


class ListRetriever:
    def __init__(self, chunks: list[RetrievedChunk]) -> None:
        self.chunks = chunks

    def retrieve(self, *, owner_id: UUID, query: str, limit: int) -> Sequence[RetrievedChunk]:
        return self.chunks


class RecordingRetriever(ListRetriever):
    def __init__(self) -> None:
        super().__init__([])
        self.queries: list[str] = []

    def retrieve(self, *, owner_id: UUID, query: str, limit: int) -> Sequence[RetrievedChunk]:
        self.queries.append(query)
        return super().retrieve(owner_id=owner_id, query=query, limit=limit)


class DownRetriever:
    def retrieve(self, *, owner_id: UUID, query: str, limit: int) -> Sequence[RetrievedChunk]:
        # Embedding adaptörünün gerçekte fırlattığı hata (infrastructure/ai/errors.py).
        raise ExternalServiceError(AI_SERVICE_MESSAGE, code=AI_SERVICE_UNAVAILABLE)


def chunks_of(count: int) -> list[RetrievedChunk]:
    return [
        RetrievedChunk(
            page_id=uuid4(),
            page_title=f"Sayfa {i}",
            heading_path=f"Sayfa {i} › Bölüm",
            text=f"metin {i}",
            score=round(0.9 - i / 100, 2),
        )
        for i in range(count)
    ]


def use(app: FastAPI, retriever: ListRetriever | DownRetriever) -> None:
    app.dependency_overrides[get_current_user] = lambda: AYSE
    app.dependency_overrides[get_search_service] = lambda: SearchService(retriever)


def test_search_returns_paged_results_in_contract_shape(app: FastAPI, client: TestClient) -> None:
    [first] = chunks = chunks_of(1)
    use(app, ListRetriever(chunks))

    response = client.get(SEARCH_URL, params={"q": "metin"})

    assert response.status_code == 200
    assert response.json() == {
        "items": [
            {
                "page_id": str(first.page_id),
                "title": "Sayfa 0",
                "heading_path": "Sayfa 0 › Bölüm",
                "snippet": "metin 0",
                "score": 0.9,
            }
        ],
        "total": 1,
        "limit": 20,
        "offset": 0,
    }


def test_limit_and_offset_page_through_at_most_20_results(app: FastAPI, client: TestClient) -> None:
    use(app, ListRetriever(chunks_of(25)))

    body = client.get(SEARCH_URL, params={"q": "metin", "limit": 5, "offset": 15}).json()

    assert body["total"] == 20
    assert [item["title"] for item in body["items"]] == [f"Sayfa {i}" for i in range(15, 20)]
    assert (body["limit"], body["offset"]) == (5, 15)


def test_no_match_returns_empty_page(app: FastAPI, client: TestClient) -> None:
    use(app, ListRetriever([]))

    body = client.get(SEARCH_URL, params={"q": "yok"}).json()

    assert body == {"items": [], "total": 0, "limit": 20, "offset": 0}


@pytest.mark.parametrize(
    "params",
    [
        {},
        {"q": ""},
        {"q": "   "},
        {"q": "a" * 201},
        {"q": "x", "limit": 0},
        {"q": "x", "limit": 101},
    ],
)
def test_invalid_query_returns_422(
    app: FastAPI, client: TestClient, params: dict[str, str | int]
) -> None:
    use(app, ListRetriever([]))

    response = client.get(SEARCH_URL, params=params)

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_query_of_200_characters_is_accepted(app: FastAPI, client: TestClient) -> None:
    use(app, ListRetriever([]))

    assert client.get(SEARCH_URL, params={"q": "a" * 200}).status_code == 200


@pytest.mark.ac("AC-10.5")
def test_embedding_service_down_returns_503(app: FastAPI, client: TestClient) -> None:
    use(app, DownRetriever())

    response = client.get(SEARCH_URL, params={"q": "metin"})

    assert response.status_code == 503
    assert response.json()["error"]["code"] == AI_SERVICE_UNAVAILABLE
    assert response.json()["error"]["message"] == AI_SERVICE_MESSAGE


def test_query_is_trimmed_before_searching(app: FastAPI, client: TestClient) -> None:
    retriever = RecordingRetriever()
    use(app, retriever)

    assert client.get(SEARCH_URL, params={"q": "  araba  "}).status_code == 200
    assert retriever.queries == ["araba"]


def test_search_requires_a_session(client: TestClient) -> None:
    response = client.get(SEARCH_URL, params={"q": "metin"})

    assert response.status_code == 401
