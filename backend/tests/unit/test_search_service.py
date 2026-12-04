"""SearchService: sayfa bazında gruplama, 20 sonuç sınırı ve metin parçası (#54).

Parça getirme sahte bir `ChunkRetriever` ile verilir; eşik ve silinmiş sayfa elemesi
`test_retrieval_service.py`'de test ediliyor.
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from uuid import UUID, uuid4

import pytest

from kovan.application.ports.retrieval import RetrievedChunk
from kovan.application.search_service import (
    CHUNKS_TO_RETRIEVE,
    MAX_RESULTS,
    SearchService,
    make_snippet,
)

AYSE = uuid4()


@dataclass
class FakeRetriever:
    chunks: list[RetrievedChunk] = field(default_factory=list)
    calls: list[tuple[UUID, str, int]] = field(default_factory=list)

    def retrieve(self, *, owner_id: UUID, query: str, limit: int) -> Sequence[RetrievedChunk]:
        self.calls.append((owner_id, query, limit))
        return self.chunks


def chunk(page_id: UUID, score: float, text: str = "metin", title: str = "Sayfa") -> RetrievedChunk:
    return RetrievedChunk(
        page_id=page_id, page_title=title, heading_path=title, text=text, score=score
    )


def test_asks_the_retriever_for_60_chunks_of_the_owner() -> None:
    retriever = FakeRetriever()

    SearchService(retriever).semantic(owner_id=AYSE, query="  araba bakımı  ")

    assert retriever.calls == [(AYSE, "araba bakımı", CHUNKS_TO_RETRIEVE)]


def test_chunks_of_the_same_page_merge_and_keep_the_best_score() -> None:
    page_a, page_b = uuid4(), uuid4()
    retriever = FakeRetriever(
        [
            chunk(page_a, 0.9, "A'nın en iyi parçası"),
            chunk(page_b, 0.7, "B'nin parçası"),
            chunk(page_a, 0.5, "A'nın zayıf parçası"),
        ]
    )

    hits = SearchService(retriever).semantic(owner_id=AYSE, query="soru")

    assert [(hit.page_id, hit.snippet, hit.score) for hit in hits] == [
        (page_a, "A'nın en iyi parçası", 0.9),
        (page_b, "B'nin parçası", 0.7),
    ]


def test_results_are_sorted_by_score_even_if_chunks_are_not() -> None:
    low, high = uuid4(), uuid4()
    retriever = FakeRetriever([chunk(low, 0.4), chunk(high, 0.8)])

    hits = SearchService(retriever).semantic(owner_id=AYSE, query="soru")

    assert [hit.page_id for hit in hits] == [high, low]


def test_at_most_20_pages_are_returned() -> None:
    chunks = [chunk(uuid4(), 1 - i / 100) for i in range(30)]

    hits = SearchService(FakeRetriever(chunks)).semantic(owner_id=AYSE, query="soru")

    assert len(hits) == MAX_RESULTS
    assert [hit.score for hit in hits] == [c.score for c in chunks[:MAX_RESULTS]]


def test_result_carries_title_and_heading_path() -> None:
    page = uuid4()
    retrieved = RetrievedChunk(
        page_id=page,
        page_title="Veritabanı",
        heading_path="Veritabanı › Normalizasyon",
        text="3NF",
        score=0.8,
    )

    [hit] = SearchService(FakeRetriever([retrieved])).semantic(owner_id=AYSE, query="3NF")

    assert (hit.title, hit.heading_path) == ("Veritabanı", "Veritabanı › Normalizasyon")


@pytest.mark.parametrize("query", ["", "   "])
def test_blank_query_returns_nothing_without_retrieving(query: str) -> None:
    retriever = FakeRetriever([chunk(uuid4(), 0.9)])

    assert SearchService(retriever).semantic(owner_id=AYSE, query=query) == []
    assert retriever.calls == []


def test_short_snippet_is_kept_but_whitespace_is_collapsed() -> None:
    assert make_snippet("bir\n\niki   üç") == "bir iki üç"


def test_long_snippet_is_cut_at_a_word_and_marked() -> None:
    snippet = make_snippet("kelime " * 100, max_chars=20)

    assert snippet == "kelime kelime kelime…"


def test_long_word_without_spaces_is_cut_at_the_limit() -> None:
    assert make_snippet("a" * 30, max_chars=10) == "a" * 10 + "…"
