"""RetrievalService: bellek içi Qdrant, elle verilen vektörler ve sahte sayfa doğrulaması (#48).

Vektörler iki boyutlu ve elle seçilmiştir; böylece kosinüs benzerliği kesin bilinir. Soru vektörü
[1, 0] iken: [1, 0] → 1.0, [0.6, 0.8] → 0.6, [0, 1] → 0.0.
"""

from collections.abc import Collection, Iterator, Sequence
from dataclasses import dataclass, field
from uuid import UUID, uuid4

import pytest
from qdrant_client import QdrantClient

from kovan.application.ports.retrieval import LivePage
from kovan.application.ports.vector import VectorPoint
from kovan.application.retrieval_service import RetrievalService
from kovan.infrastructure.vector.qdrant_index import QdrantVectorIndex

QUESTION = [1.0, 0.0]
CLOSE, RELATED, UNRELATED = [1.0, 0.0], [0.6, 0.8], [0.0, 1.0]
MIN_SCORE = 0.35
AYSE, MEHMET = uuid4(), uuid4()


class QuestionEmbeddings:
    """Her soruyu aynı vektöre çevirir; sorulan metinleri kaydeder."""

    dimension = 2

    def __init__(self) -> None:
        self.texts: list[str] = []

    def embed(self, texts: Sequence[str]) -> list[list[float]]:
        self.texts.extend(texts)
        return [QUESTION for _ in texts]


@dataclass
class FakeLivePages:
    """Silinmemiş sayfaların güncel başlığı ve sürümü (sahiplik Qdrant filtresiyle test edilir).

    Sürüm verilmezse 1'dir; `add_page` de parçaları 1. sürümle yazar.
    """

    titles_by_id: dict[UUID, str]
    versions: dict[UUID, int] = field(default_factory=dict)
    asked: list[set[UUID]] = field(default_factory=list)

    def find(self, *, owner_id: UUID, page_ids: Collection[UUID]) -> dict[UUID, LivePage]:
        self.asked.append(set(page_ids))
        return {
            page: LivePage(title=title, version=self.versions.get(page, 1))
            for page, title in self.titles_by_id.items()
            if page in page_ids
        }


@pytest.fixture
def index() -> Iterator[QdrantVectorIndex]:
    client = QdrantClient(":memory:")
    vector_index = QdrantVectorIndex(client, dimension=2)
    vector_index.ensure_collection()
    yield vector_index
    client.close()


def add_page(index: QdrantVectorIndex, owner: UUID, vector: list[float], text: str) -> UUID:
    page_id = uuid4()
    point = VectorPoint(chunk_no=0, vector=vector, text=text, heading_path="Eski başlık")
    index.replace_page(
        owner_id=owner, page_id=page_id, page_title="Eski başlık", page_version=1, points=[point]
    )
    return page_id


def service(index: QdrantVectorIndex, live: FakeLivePages) -> RetrievalService:
    return RetrievalService(QuestionEmbeddings(), index, live, min_score=MIN_SCORE)


def test_returns_chunks_above_the_threshold_closest_first_with_current_titles(
    index: QdrantVectorIndex,
) -> None:
    close = add_page(index, AYSE, CLOSE, "çok ilgili")
    related = add_page(index, AYSE, RELATED, "ilgili")
    add_page(index, AYSE, UNRELATED, "alakasız")
    live = FakeLivePages({close: "Veritabanı", related: "Normalizasyon"})

    chunks = service(index, live).retrieve(owner_id=AYSE, query="3NF nedir?", limit=10)

    assert [(c.page_id, c.page_title, c.text) for c in chunks] == [
        (close, "Veritabanı", "çok ilgili"),
        (related, "Normalizasyon", "ilgili"),
    ]
    assert chunks[0].score == pytest.approx(1.0)
    assert chunks[1].score == pytest.approx(0.6)


@pytest.mark.ac("AC-10.4")
def test_deleted_page_is_dropped_before_its_vectors_are_removed(index: QdrantVectorIndex) -> None:
    deleted = add_page(index, AYSE, CLOSE, "silinen sayfanın parçası")
    kept = add_page(index, AYSE, RELATED, "duran sayfanın parçası")
    live = FakeLivePages({kept: "Duran"})  # silinen sayfa veritabanında artık "silinmiş"

    chunks = service(index, live).retrieve(owner_id=AYSE, query="soru", limit=10)

    assert [chunk.page_id for chunk in chunks] == [kept]
    assert deleted in live.asked[0]  # Qdrant'ta hâlâ duruyordu, veritabanı eledi


@pytest.mark.ac("AC-10.3")
def test_chunk_of_an_older_page_version_is_dropped(index: QdrantVectorIndex) -> None:
    # Sayfa düzenlendi (sürüm 2) ama yeniden indekslenmedi; Qdrant'ta 1. sürümün metni duruyor.
    # İndeksleme başarısız olup durmuş olsa bile eski metin aramada ve sohbette kullanılmamalı.
    edited = add_page(index, AYSE, CLOSE, "kullanıcının sildiği eski satır")
    current = add_page(index, AYSE, RELATED, "güncel sayfanın parçası")
    live = FakeLivePages({edited: "Düzenlenen", current: "Güncel"}, versions={edited: 2})

    chunks = service(index, live).retrieve(owner_id=AYSE, query="soru", limit=10)

    assert [chunk.page_id for chunk in chunks] == [current]


@pytest.mark.ac("AC-10.3")
def test_stale_chunks_do_not_push_current_ones_out_of_the_limit(index: QdrantVectorIndex) -> None:
    # Düzenlenen sayfalar yeniden indekslenemedi (R-11) ve eski parçaları soruya en yakın olanlar.
    # Eski parçalar veritabanı doğrulamasında elenince limitin yeri güncel parçalarla dolmalı;
    # yoksa "Sayfalarına Sor" ilgili not varken "bulamadım" der.
    stale = [add_page(index, AYSE, CLOSE, f"eski sürümün parçası {i}") for i in range(3)]
    current = add_page(index, AYSE, RELATED, "güncel sayfanın parçası")
    live = FakeLivePages(
        {**dict.fromkeys(stale, "Düzenlenen"), current: "Güncel"}, versions=dict.fromkeys(stale, 2)
    )

    chunks = service(index, live).retrieve(owner_id=AYSE, query="soru", limit=3)

    assert [chunk.page_id for chunk in chunks] == [current]


@pytest.mark.ac("AC-10.2")
@pytest.mark.ac("AC-11.3")
def test_other_users_chunks_are_never_returned(index: QdrantVectorIndex) -> None:
    mine = add_page(index, AYSE, RELATED, "benim notum")
    theirs = add_page(index, MEHMET, CLOSE, "Mehmet'in aynı konudaki notu")
    live = FakeLivePages({mine: "Benim", theirs: "Mehmet'in"})

    chunks = service(index, live).retrieve(owner_id=AYSE, query="soru", limit=10)

    assert [chunk.page_id for chunk in chunks] == [mine]


def test_nothing_above_the_threshold_returns_nothing_without_asking_the_database(
    index: QdrantVectorIndex,
) -> None:
    add_page(index, AYSE, UNRELATED, "alakasız")
    live = FakeLivePages({})

    assert service(index, live).retrieve(owner_id=AYSE, query="soru", limit=10) == []
    assert live.asked == []


def test_question_is_embedded_once_and_limit_is_respected(index: QdrantVectorIndex) -> None:
    pages = [add_page(index, AYSE, CLOSE, f"parça {i}") for i in range(3)]
    embeddings = QuestionEmbeddings()
    retriever = RetrievalService(
        embeddings, index, FakeLivePages(dict.fromkeys(pages, "Sayfa")), min_score=MIN_SCORE
    )

    chunks = retriever.retrieve(owner_id=AYSE, query="Ankara'nın nüfusu", limit=2)

    assert len(chunks) == 2
    assert embeddings.texts == ["Ankara'nın nüfusu"]
