"""Arama uç noktası (docs/api-contract.md "Arama", US-10). Oturum ister (401)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import StringConstraints

from kovan.api.deps import CurrentUser, get_search_service
from kovan.api.schemas.search import SearchPageResponse, SearchResultResponse
from kovan.application.search_service import SearchService

router = APIRouter(prefix="/search", tags=["search"])

Service = Annotated[SearchService, Depends(get_search_service)]
# Baştaki/sondaki boşluklar atılır; yalnız boşluktan oluşan sorgu da 422 döner.
SearchQuery = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200), Query()
]


@router.get("")
def search(
    user: CurrentUser,
    service: Service,
    q: SearchQuery,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> SearchPageResponse:
    """Anlamsal arama: sayfa başına en iyi parça, en fazla 20 sonuç. Embedding kapalıysa 503."""
    hits = service.semantic(owner_id=user.id, query=q)
    return SearchPageResponse(
        items=[SearchResultResponse.from_hit(hit) for hit in hits[offset : offset + limit]],
        total=len(hits),
        limit=limit,
        offset=offset,
    )
