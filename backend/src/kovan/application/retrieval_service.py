"""Parça getirme servisi (docs/architecture.md § 5.3): arama ve "Sayfalarına Sor"un ortak adımı.

Akış: soruyu vektöre çevir → Qdrant'ta yalnızca sahibinin parçalarında ara (R-12) → benzerlik
eşiğinin altındakileri at → kalan sayfaları PostgreSQL'den doğrula.

Neden PostgreSQL'e de bakılıyor? Qdrant türetilmiş bir indekstir ve sayfadaki değişikliği ancak
indeksleme döngüsü işleyince öğrenir (~10 sn). O arada Qdrant'ta eski parçalar durur. Doğrulama
iki şeyi eler:
- Silinen sayfanın parçalarını (AC-06.1, AC-10.4).
- Sayfanın güncel sürümünden olmayan parçaları (AC-10.3). Sayfa düzenlendiyse eski metin,
  yeniden indekslenene kadar ne aramada görünür ne de sohbette modele gider. İndeksleme
  başarısız olup durmuşsa (R-11) da öyle; kullanıcının sildiği bir satır böylece hiçbir yerde
  kalmaz. Bedeli: Düzenlenen sayfa yeniden indekslenene kadar aramada çıkmaz.
"""

from uuid import UUID

from kovan.application.ports.ai import EmbeddingProvider
from kovan.application.ports.retrieval import LivePage, LivePages, RetrievedChunk
from kovan.application.ports.vector import VectorHit, VectorIndex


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
        """En yakın önce en fazla `limit` parça; eski parçalar elenince daha az olabilir."""
        [vector] = self._embeddings.embed([query])
        hits = self._vector_index.search(owner_id=owner_id, vector=vector, limit=limit)
        relevant = [hit for hit in hits if hit.score >= self._min_score]
        if not relevant:
            return []  # veritabanına sormaya gerek yok
        live = self._live_pages.find(owner_id=owner_id, page_ids={hit.page_id for hit in relevant})
        return [
            RetrievedChunk(
                page_id=hit.page_id,
                page_title=live[hit.page_id].title,
                heading_path=hit.heading_path,
                text=hit.text,
                score=hit.score,
            )
            for hit in relevant
            if _is_current(hit, live)
        ]


def _is_current(hit: VectorHit, live: dict[UUID, LivePage]) -> bool:
    """Sayfa silinmemiş ve kullanıcının (R-08, R-12), parça da güncel sürümünden (AC-10.3)."""
    page = live.get(hit.page_id)
    return page is not None and page.version == hit.page_version
