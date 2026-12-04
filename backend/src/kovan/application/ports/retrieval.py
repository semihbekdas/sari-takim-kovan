"""Parça getirme port'ları (docs/architecture.md § 5.3–5.4).

- `ChunkRetriever`: Anlamsal arama ve "Sayfalarına Sor"un ortak kullandığı adım; uygulaması
  `application/retrieval_service.py`.
- `LivePages`: Qdrant'tan gelen sayfa kimliklerini PostgreSQL'den doğrulamak için (ADR-005 madde 6);
  uygulaması `infrastructure/db/live_pages.py`.
"""

from collections.abc import Collection, Sequence
from dataclasses import dataclass
from typing import Protocol
from uuid import UUID


@dataclass(frozen=True)
class RetrievedChunk:
    page_id: UUID
    page_title: str
    heading_path: str
    text: str
    score: float


class ChunkRetriever(Protocol):
    """Soruya en yakın parçaları, en yakın önce ve sayfaya göre gruplamadan getirir.

    Uygulayan taraf parçaları YALNIZCA `owner_id` kullanıcısının silinmemiş sayfalarından getirir
    (R-08, R-12) ve benzerlik eşiğinin (`SEARCH_MIN_SCORE`) altındakileri atar. Hiç parça
    dönmüyorsa notlarda ilgili içerik yok demektir (AC-11.2).
    """

    def retrieve(self, *, owner_id: UUID, query: str, limit: int) -> Sequence[RetrievedChunk]: ...


class LivePages(Protocol):
    def titles(self, *, owner_id: UUID, page_ids: Collection[UUID]) -> dict[UUID, str]:
        """Verilen sayfalardan `owner_id`'ye ait ve silinmemiş olanların güncel başlıkları."""
        ...
