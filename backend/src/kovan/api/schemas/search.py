from uuid import UUID

from pydantic import BaseModel

from kovan.application.search_service import SearchHit


class SearchResultResponse(BaseModel):
    page_id: UUID
    title: str
    heading_path: str
    snippet: str  # düz metin; vurgulamayı frontend yapar
    score: float  # kosinüs benzerliği

    @classmethod
    def from_hit(cls, hit: SearchHit) -> "SearchResultResponse":
        return cls(
            page_id=hit.page_id,
            title=hit.title,
            heading_path=hit.heading_path,
            snippet=hit.snippet,
            score=hit.score,
        )


class SearchPageResponse(BaseModel):
    """Sayfalı yanıt (docs/api-contract.md "Genel"): `total` ≤ 20."""

    items: list[SearchResultResponse]
    total: int
    limit: int
    offset: int
