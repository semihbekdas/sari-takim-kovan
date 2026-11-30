"""Sayfa deposu port'ları (domain-design.md § 3, architecture.md § 5.1).

Her işlem `owner_id` ile yapılır: Bir kullanıcı başkasının sayfasını göremez, değiştiremez (R-04).
"""

from contextlib import AbstractContextManager
from dataclasses import dataclass
from datetime import datetime
from typing import Protocol
from uuid import UUID

from kovan.domain.pages import Page


@dataclass(frozen=True)
class PageRef:
    """Breadcrumb'daki bir üst sayfa."""

    id: UUID
    title: str


@dataclass(frozen=True)
class TreeNode:
    """Sol menüdeki bir sayfa (AC-05.1)."""

    id: UUID
    parent_id: UUID | None
    title: str
    has_children: bool


class PageRepository(Protocol):
    def add(self, page: Page) -> None:
        """Yeni sayfayı kaydeder."""
        ...

    def get(self, *, owner_id: UUID, page_id: UUID) -> Page | None:
        """Kullanıcının silinmemiş sayfası; yoksa, başkasınınsa ya da silinmişse `None`."""
        ...

    def update(self, page: Page, *, expected_version: int) -> None:
        """Sayfayı yalnızca veritabanındaki sürüm hâlâ `expected_version` ise yazar (R-07).

        Sürüm değişmişse (ör. başka bir sekmede kaydedildiyse) `ConflictError` fırlatır.
        Kontrol `UPDATE … WHERE version = :beklenen` ile tek adımda yapılır; böylece aynı anda
        gelen iki kayıttan yalnızca biri geçer. Silinmiş sayfa da kaydedilemez (`ConflictError`).
        """
        ...

    def delete_tree(self, *, owner_id: UUID, page_id: UUID, now: datetime) -> int:
        """Sayfayı ve silinmemiş bütün alt sayfalarını silinmiş işaretler (R-08).

        Her birinin sürümü 1 artar; indeksleme döngüsü böylece vektörlerini siler (R-10).
        Silinen sayfa sayısını döndürür.
        """
        ...

    def tree(self, *, owner_id: UUID, limit: int) -> list[TreeNode]:
        """Kullanıcının silinmemiş sayfaları; kardeşler başlığa göre Türkçe alfabetik (AC-05.1)."""
        ...

    def breadcrumbs(self, *, owner_id: UUID, page_id: UUID) -> list[PageRef]:
        """Üst sayfalar, en üstteki önce (AC-05.2); sayfanın kendisi listede yoktur."""
        ...


class PageTransactions(Protocol):
    def begin(self) -> AbstractContextManager[PageRepository]:
        """Bir veritabanı işlemi açar: `with` bloğu hatasız biterse commit, hata olursa rollback."""
        ...
