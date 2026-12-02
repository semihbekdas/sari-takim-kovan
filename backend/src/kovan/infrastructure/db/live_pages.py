"""`LivePages`'in PostgreSQL uygulaması: Qdrant sonuçlarının doğrulanması (ADR-005 madde 6)."""

from collections.abc import Collection
from uuid import UUID

from sqlalchemy import Engine, select

from kovan.infrastructure.db.tables import pages


class SqlLivePages:
    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def titles(self, *, owner_id: UUID, page_ids: Collection[UUID]) -> dict[UUID, str]:
        if not page_ids:
            return {}
        query = select(pages.c.id, pages.c.title).where(
            pages.c.owner_id == owner_id,
            pages.c.id.in_(page_ids),
            pages.c.deleted_at.is_(None),
        )
        with self._engine.connect() as connection:
            return {row.id: row.title for row in connection.execute(query)}
