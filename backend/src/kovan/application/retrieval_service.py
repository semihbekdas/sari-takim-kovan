"""Parça getirme servisi (docs/architecture.md § 5.3): arama ve "Sayfalarına Sor"un ortak adımı.

Akış: soruyu vektöre çevir → Qdrant'ta yalnızca sahibinin parçalarında ara (R-12) → benzerlik
eşiğinin altındakileri at → kalan sayfaları PostgreSQL'den doğrula.

Neden PostgreSQL'e de bakılıyor? Qdrant türetilmiş bir indekstir ve sayfadaki değişikliği ancak
indeksleme döngüsü işleyince öğrenir (~10 sn). Silinen sayfanın parçaları o arada Qdrant'ta
durur; doğrulama onları hemen eler (AC-06.1, AC-10.4). Başlık da veritabanındaki güncel hâliyle
döner.
"""

from uuid import UUID

from kovan.application.ports.ai import EmbeddingProvider
from kovan.application.ports.retrieval import LivePages, RetrievedChunk
from kovan.application.ports.vector import VectorIndex


class RetrievalService:
    def __init__(
        self,
        embeddings: EmbeddingProvider,
        vector_index: VectorIndex,
        live_pages: LivePages,
        *,
        min_score: float,
    ) -> None:
        self._embeddings = embeddings
        self._vector_index = vector_index
        self._live_pages = live_pages
        self._min_score = min_score

    def retrieve(self, *, owner_id: UUID, query: str, limit: int) -> list[RetrievedChunk]:
        """En yakın önce en fazla `limit` parça; silinmiş sayfalar elenince daha az olabilir."""
        [vector] = self._embeddings.embed([query])
        hits = self._vector_index.search(owner_id=owner_id, vector=vector, limit=limit)
        relevant = [hit for hit in hits if hit.score >= self._min_score]
        if not relevant:
            return []  # veritabanına sormaya gerek yok
        titles = self._live_pages.titles(
            owner_id=owner_id, page_ids={hit.page_id for hit in relevant}
        )
        return [
            RetrievedChunk(
                page_id=hit.page_id,
                page_title=titles[hit.page_id],
                heading_path=hit.heading_path,
                text=hit.text,
                score=hit.score,
            )
            for hit in relevant
            if hit.page_id in titles  # silinmiş ya da başkasının sayfası (R-08, R-12)
        ]
