"""Parça getirme uçtan uca (#48): Sayfa gerçek PostgreSQL'e kaydedilir ve indekslenir; arama
Qdrant'ın sonucunu `SqlLivePages` ile veritabanından doğrular.

Testlerdeki önemli an: Sayfa değiştikten sonra indeksleme döngüsü henüz çalışmamıştır. Qdrant'ta
eski bilgi durur; doğru sonucu veritabanı doğrulaması sağlar.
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
from kovan.application.ports.retrieval import LivePage
from kovan.application.retrieval_service import RetrievalService
from kovan.domain.pages import Page
from kovan.infrastructure.ai.fake import FakeEmbeddingProvider
from kovan.infrastructure.db.live_pages import SqlLivePages
from kovan.infrastructure.db.page_repository import SqlPageTransactions
from kovan.infrastructure.db.pending_pages import SqlPendingPages
from kovan.infrastructure.db.tables import users
from kovan.infrastructure.vector.qdrant_index import QdrantVectorIndex

pytestmark = pytest.mark.integration

T0 = datetime(2026, 11, 30, 12, 0, tzinfo=UTC)
INDEXED = T0 + timedelta(seconds=10)  # düzenleme bekleme süresi geçti
DIM = 64
TEXT = "3NF geçişli bağımlılığı kaldırır"


def paragraph(text: str) -> dict[str, Any]:
    return {"type": "paragraph", "content": [{"type": "text", "text": text}]}


def add_user(engine: Engine, email: str) -> UUID:
    user_id = uuid4()
    with engine.begin() as connection:
        connection.execute(
            insert(users).values(id=user_id, email=email, display_name="Test", password_hash="$t")
        )
    return user_id


@pytest.fixture
def owner(clean_users: Engine) -> UUID:
    return add_user(clean_users, "ayse@ornek.com")


@pytest.fixture
def vector_index() -> Iterator[QdrantVectorIndex]:
    client = QdrantClient(":memory:")
    yield QdrantVectorIndex(client, dimension=DIM)
    client.close()


@pytest.fixture
def page_service(db_engine: Engine) -> PageService:
    return PageService(SqlPageTransactions(db_engine), clock=lambda: T0)


@pytest.fixture
def retriever(db_engine: Engine, vector_index: QdrantVectorIndex) -> RetrievalService:
    embeddings = FakeEmbeddingProvider(DIM)
    return RetrievalService(embeddings, vector_index, SqlLivePages(db_engine), min_score=0.1)


def index_now(engine: Engine, vector_index: QdrantVectorIndex) -> None:
    IndexingService(
        SqlPendingPages(engine),
        partial(chunk_page, max_chars=1000),
        FakeEmbeddingProvider(DIM),
        vector_index,
        settle_seconds=10,
    ).run_once(INDEXED)


def indexed_page(
    service: PageService, engine: Engine, vector_index: QdrantVectorIndex, owner: UUID
) -> Page:
    page = service.create(
        owner_id=owner, title="Veritabanı", parent_id=None, content=[paragraph(TEXT)]
    ).page
    index_now(engine, vector_index)
    return page


def test_saved_and_indexed_page_is_found(
    db_engine: Engine,
    vector_index: QdrantVectorIndex,
    page_service: PageService,
    retriever: RetrievalService,
    owner: UUID,
) -> None:
    page = indexed_page(page_service, db_engine, vector_index, owner)

    chunks = retriever.retrieve(owner_id=owner, query=TEXT, limit=5)

    assert [(c.page_id, c.page_title, c.heading_path, c.text) for c in chunks] == [
        (page.id, "Veritabanı", "Veritabanı", TEXT)
    ]


@pytest.mark.ac("AC-06.1")
@pytest.mark.ac("AC-10.4")
def test_deleted_page_disappears_from_search_before_reindexing(
    db_engine: Engine,
    vector_index: QdrantVectorIndex,
    page_service: PageService,
    retriever: RetrievalService,
    owner: UUID,
) -> None:
    page = indexed_page(page_service, db_engine, vector_index, owner)

    page_service.delete(owner_id=owner, page_id=page.id)

    assert retriever.retrieve(owner_id=owner, query=TEXT, limit=5) == []
    # Vektörler Qdrant'ta hâlâ duruyor (döngü çalışmadı); sonucu veritabanı doğrulaması eledi.
    still_in_qdrant = vector_index.search(owner_id=owner, vector=[1.0] * DIM, limit=5)
    assert [hit.page_id for hit in still_in_qdrant] == [page.id]


@pytest.mark.ac("AC-10.3")
def test_edited_page_never_shows_its_old_text_and_is_found_again_after_reindexing(
    db_engine: Engine,
    vector_index: QdrantVectorIndex,
    page_service: PageService,
    retriever: RetrievalService,
    owner: UUID,
) -> None:
    page = indexed_page(page_service, db_engine, vector_index, owner)
    new_text = "BCNF her belirleyicinin aday anahtar olmasını ister"

    page_service.update(
        owner_id=owner,
        page_id=page.id,
        title="Normalizasyon",
        content=[paragraph(new_text)],
        version=1,
    )

    # Yeniden indekslenmeden önce: Qdrant'ta eski metin duruyor ama kullanılmıyor.
    assert retriever.retrieve(owner_id=owner, query=TEXT, limit=5) == []
    index_now(db_engine, vector_index)
    [chunk] = retriever.retrieve(owner_id=owner, query=new_text, limit=5)
    assert (chunk.page_title, chunk.text) == ("Normalizasyon", new_text)


def test_live_pages_returns_only_the_owners_live_pages(
    db_engine: Engine, page_service: PageService, owner: UUID
) -> None:
    live = page_service.create(owner_id=owner, title="Duran", parent_id=None, content=[]).page
    deleted = page_service.create(owner_id=owner, title="Silinen", parent_id=None, content=[]).page
    page_service.delete(owner_id=owner, page_id=deleted.id)
    stranger = add_user(db_engine, "mehmet@ornek.com")
    theirs = page_service.create(owner_id=stranger, title="Mehmet'in", parent_id=None, content=[])

    found = SqlLivePages(db_engine).find(
        owner_id=owner, page_ids={live.id, deleted.id, theirs.page.id}
    )

    assert found == {live.id: LivePage(title="Duran", version=1)}
    assert SqlLivePages(db_engine).find(owner_id=owner, page_ids=set()) == {}
