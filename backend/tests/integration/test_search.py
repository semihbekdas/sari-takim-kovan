"""Anlamsal arama uçtan uca (#54): Sayfa gerçek PostgreSQL'e kaydedilir, indekslenir ve
`SearchService` ile aranır.
"""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from functools import partial
from typing import Any
from uuid import UUID, uuid4

import pytest
from qdrant_client import QdrantClient
from sqlalchemy import Engine, insert

from kovan.application.chunking import chunk_page
from kovan.application.indexing_service import IndexingService
from kovan.application.page_service import PageService
from kovan.application.retrieval_service import RetrievalService
from kovan.application.search_service import SearchService
from kovan.infrastructure.ai.fake import FakeEmbeddingProvider
from kovan.infrastructure.db.live_pages import SqlLivePages
from kovan.infrastructure.db.page_repository import SqlPageTransactions
from kovan.infrastructure.db.pending_pages import SqlPendingPages
from kovan.infrastructure.db.tables import users
from kovan.infrastructure.vector.qdrant_index import QdrantVectorIndex

pytestmark = pytest.mark.integration

T0 = datetime(2026, 12, 2, 12, 0, tzinfo=UTC)
SETTLE = timedelta(seconds=10)
DIM = 256
OLD_TEXT = "Üçüncü normal form geçişli bağımlılığı kaldırır"
NEW_TEXT = "Kahve demlerken suyun sıcaklığı doksan derece olmalı"


def paragraph(text: str) -> dict[str, Any]:
    return {"type": "paragraph", "content": [{"type": "text", "text": text}]}


@pytest.fixture
def owner(clean_users: Engine) -> UUID:
    user_id = uuid4()
    with clean_users.begin() as connection:
        connection.execute(
            insert(users).values(
                id=user_id, email="ayse@ornek.com", display_name="Test", password_hash="$t"
            )
        )
    return user_id


@pytest.fixture
def vector_index() -> Iterator[QdrantVectorIndex]:
    client = QdrantClient(":memory:")
    yield QdrantVectorIndex(client, dimension=DIM)
    client.close()


@pytest.fixture
def page_service(db_engine: Engine) -> PageService:
    return PageService(SqlPageTransactions(db_engine), clock=lambda: T0)


@pytest.fixture
def search(db_engine: Engine, vector_index: QdrantVectorIndex) -> SearchService:
    live_pages = SqlLivePages(db_engine)
    retriever = RetrievalService(
        FakeEmbeddingProvider(DIM), vector_index, live_pages, min_score=0.25
    )
    return SearchService(retriever)


def index_now(engine: Engine, vector_index: QdrantVectorIndex) -> None:
    """İndeksleme döngüsünün bir turu; düzenleme bekleme süresi geçmiş sayılır."""
    IndexingService(
        SqlPendingPages(engine),
        partial(chunk_page, max_chars=1000),
        FakeEmbeddingProvider(DIM),
        vector_index,
        settle_seconds=int(SETTLE.total_seconds()),
    ).run_once(T0 + SETTLE)


def test_page_with_two_matching_sections_is_listed_once(
    db_engine: Engine,
    vector_index: QdrantVectorIndex,
    page_service: PageService,
    search: SearchService,
    owner: UUID,
) -> None:
    content = [
        {"type": "heading", "props": {"level": 2}, "content": [{"type": "text", "text": "Giriş"}]},
        paragraph(OLD_TEXT),
        {"type": "heading", "props": {"level": 2}, "content": [{"type": "text", "text": "Özet"}]},
        paragraph(f"Kısaca: {OLD_TEXT}"),
    ]
    page = page_service.create(owner_id=owner, title="Veritabanı", parent_id=None, content=content)
    index_now(db_engine, vector_index)

    hits = search.semantic(owner_id=owner, query=OLD_TEXT)

    assert [(hit.page_id, hit.heading_path, hit.snippet) for hit in hits] == [
        (page.page.id, "Veritabanı › Giriş", OLD_TEXT)
    ]


@pytest.mark.ac("AC-10.3")
def test_after_reindexing_new_content_is_found_and_old_content_is_not(
    db_engine: Engine,
    vector_index: QdrantVectorIndex,
    page_service: PageService,
    search: SearchService,
    owner: UUID,
) -> None:
    page = page_service.create(
        owner_id=owner, title="Notlar", parent_id=None, content=[paragraph(OLD_TEXT)]
    ).page
    index_now(db_engine, vector_index)

    page_service.update(
        owner_id=owner, page_id=page.id, title="Notlar", content=[paragraph(NEW_TEXT)], version=1
    )
    index_now(db_engine, vector_index)

    assert search.semantic(owner_id=owner, query=OLD_TEXT) == []
    [hit] = search.semantic(owner_id=owner, query=NEW_TEXT)
    assert (hit.page_id, hit.snippet) == (page.id, NEW_TEXT)


@pytest.mark.ac("AC-10.4")
def test_deleted_page_is_not_found_even_before_reindexing(
    db_engine: Engine,
    vector_index: QdrantVectorIndex,
    page_service: PageService,
    search: SearchService,
    owner: UUID,
) -> None:
    page = page_service.create(
        owner_id=owner, title="Notlar", parent_id=None, content=[paragraph(OLD_TEXT)]
    ).page
    index_now(db_engine, vector_index)

    page_service.delete(owner_id=owner, page_id=page.id)

    assert search.semantic(owner_id=owner, query=OLD_TEXT) == []
