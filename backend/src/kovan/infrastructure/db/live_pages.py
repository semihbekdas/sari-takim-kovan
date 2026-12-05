"""`LivePages`'in PostgreSQL uygulaması: Qdrant sonuçlarının doğrulanması (ADR-005 madde 6)."""

from collections.abc import Collection
from uuid import UUID

from sqlalchemy import Engine, select

from kovan.application.ports.retrieval import LivePage
from kovan.infrastructure.db.tables import pages


class SqlLivePages:
    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def find(self, *, owner_id: UUID, page_ids: Collection[UUID]) -> dict[UUID, LivePage]:
        if not page_ids:
            return {}
        query = select(pages.c.id, pages.c.title, pages.c.version).where(
            pages.c.owner_id == owner_id,
            pages.c.id.in_(page_ids),
            pages.c.deleted_at.is_(None),
        )
        with self._engine.connect() as connection:
            return {
                row.id: LivePage(title=row.title, version=row.version)
                for row in connection.execute(query)
            }
