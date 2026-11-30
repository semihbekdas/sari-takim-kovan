"""Sayfa oluşturma, görüntüleme, kaydetme ve silme (US-03, US-04, US-05, US-06).

R-04: Başkasının, silinmiş ya da olmayan sayfa için hep aynı 404; varlığı belli olmaz (AC-03.4).
"""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from kovan.application.ports.pages import PageRef, PageRepository, PageTransactions, TreeNode
from kovan.domain.content import PageContent
from kovan.domain.errors import NotFoundError
from kovan.domain.pages import Page

TREE_LIMIT = 1000  # docs/api-contract.md: ağaç en fazla 1000 sayfa döndürür
PAGE_NOT_FOUND_MESSAGE = "Sayfa bulunamadı."
PARENT_NOT_FOUND_MESSAGE = "Üst sayfa bulunamadı."


def _utc_now() -> datetime:
    return datetime.now(UTC)


@dataclass(frozen=True)
class PageDetails:
    """Sayfa ve breadcrumb'ı (AC-03.3)."""

    page: Page
    breadcrumbs: list[PageRef]


class PageService:
    def __init__(self, pages: PageTransactions, clock: Callable[[], datetime] = _utc_now) -> None:
        self._pages = pages
        self._clock = clock

    def create(
        self, *, owner_id: UUID, title: str | None, parent_id: UUID | None, content: Any
    ) -> PageDetails:
        """Yeni sayfa açar (AC-03.1); üst sayfa verildiyse kullanıcıya ait olmalı (AC-05.3)."""
        page_content = PageContent([] if content is None else content)  # R-06
        with self._pages.begin() as repository:
            if parent_id is not None:
                _get_owned(repository, owner_id, parent_id, PARENT_NOT_FOUND_MESSAGE)
            page = Page.create(
                owner_id=owner_id,
                parent_id=parent_id,
                title=title,
                content=page_content,
                now=self._clock(),
            )
            repository.add(page)
            return _details(repository, page)

    def tree(self, *, owner_id: UUID) -> list[TreeNode]:
        """Sol menü için kullanıcının sayfaları (AC-05.1); başkasının sayfası hiç gelmez (R-04)."""
        with self._pages.begin() as repository:
            return repository.tree(owner_id=owner_id, limit=TREE_LIMIT)

    def get(self, *, owner_id: UUID, page_id: UUID) -> PageDetails:
        """Kullanıcının kendi sayfası; değilse 404 (AC-03.3, AC-03.4)."""
        with self._pages.begin() as repository:
            page = _get_owned(repository, owner_id, page_id, PAGE_NOT_FOUND_MESSAGE)
            return _details(repository, page)

    def update(
        self, *, owner_id: UUID, page_id: UUID, title: str | None, content: Any, version: int
    ) -> PageDetails:
        """Kaydeder: Sürüm eskiyse 409 (R-07, AC-04.3); sürüm artar ve indeks bekler (AC-04.5)."""
        page_content = PageContent(content)  # R-06
        with self._pages.begin() as repository:
            current = _get_owned(repository, owner_id, page_id, PAGE_NOT_FOUND_MESSAGE)
            edited = current.edit(
                title=title, content=page_content, expected_version=version, now=self._clock()
            )
            repository.update(edited, expected_version=version)
            return _details(repository, edited)

    def delete(self, *, owner_id: UUID, page_id: UUID) -> None:
        """Sayfayı alt sayfalarıyla siler (R-08, AC-06.1); başkasının ya da olmayan sayfa 404."""
        with self._pages.begin() as repository:
            _get_owned(repository, owner_id, page_id, PAGE_NOT_FOUND_MESSAGE)
            repository.delete_tree(owner_id=owner_id, page_id=page_id, now=self._clock())


def _get_owned(repository: PageRepository, owner_id: UUID, page_id: UUID, message: str) -> Page:
    page = repository.get(owner_id=owner_id, page_id=page_id)
    if page is None:
        raise NotFoundError(message, code="PAGE_NOT_FOUND")
    return page


def _details(repository: PageRepository, page: Page) -> PageDetails:
    return PageDetails(page, repository.breadcrumbs(owner_id=page.owner_id, page_id=page.id))
