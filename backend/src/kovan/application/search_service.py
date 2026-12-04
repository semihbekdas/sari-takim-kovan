"""Anlamsal arama servisi (docs/architecture.md § 5.3, US-10).

Parçaları `ChunkRetriever` getirir (eşik, R-12 ve silinmiş sayfa elemesi orada yapılır). Bu servis
yalnızca sonuçları sayfa bazında birleştirir: Her sayfanın en yüksek skorlu parçası kalır.

Neden 60 parça isteniyor? Bir sayfa birden çok parçayla üst sıraları doldurabilir; 20 farklı
sayfaya ulaşmak için daha fazla parça getirilir (Semih'in #62'deki kararı).
"""

from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID

from kovan.application.ports.retrieval import ChunkRetriever, RetrievedChunk

CHUNKS_TO_RETRIEVE = 60
MAX_RESULTS = 20
SNIPPET_MAX_CHARS = 300


@dataclass(frozen=True)
class SearchHit:
    page_id: UUID
    title: str
    heading_path: str
    snippet: str
    score: float


class SearchService:
    def __init__(self, retriever: ChunkRetriever) -> None:
        self._retriever = retriever

    def semantic(self, *, owner_id: UUID, query: str) -> list[SearchHit]:
        """En iyi skor önce, her sayfa bir kez, en fazla `MAX_RESULTS` sonuç."""
        query = query.strip()
        if not query:
            return []
        chunks = self._retriever.retrieve(owner_id=owner_id, query=query, limit=CHUNKS_TO_RETRIEVE)
        return [_to_hit(chunk) for chunk in best_chunk_per_page(chunks)[:MAX_RESULTS]]


def best_chunk_per_page(chunks: Sequence[RetrievedChunk]) -> list[RetrievedChunk]:
    """Her sayfanın en yüksek skorlu parçası; skora göre azalan sırada."""
    best: dict[UUID, RetrievedChunk] = {}
    for chunk in chunks:
        current = best.get(chunk.page_id)
        if current is None or chunk.score > current.score:
            best[chunk.page_id] = chunk
    return sorted(best.values(), key=lambda chunk: chunk.score, reverse=True)


def make_snippet(text: str, max_chars: int = SNIPPET_MAX_CHARS) -> str:
    """Parça metninin başı; uzunsa son kelimede kesilip "…" eklenir."""
    text = " ".join(text.split())
    if len(text) <= max_chars:
        return text
    head = text[: max_chars + 1]  # bir fazla: sınırda biten kelime de sığsın
    cut = head.rsplit(" ", 1)[0] if " " in head else text[:max_chars]
    return f"{cut}…"


def _to_hit(chunk: RetrievedChunk) -> SearchHit:
    return SearchHit(
        page_id=chunk.page_id,
        title=chunk.page_title,
        heading_path=chunk.heading_path,
        snippet=make_snippet(chunk.text),
        score=chunk.score,
    )
