"""Testlerde kullanılan fake port uygulamaları, sabitler ve test ayarları."""

from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass, field, replace
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from kovan.application.errors import AuthenticationError
from kovan.application.ports.pages import PageRef, TreeNode
from kovan.application.ports.retrieval import RetrievedChunk
from kovan.config import Settings
from kovan.domain.errors import ConflictError
from kovan.domain.pages import Page, version_conflict
from kovan.domain.users import User

# Bağlanılamayan bir adres: Testler gerçek veritabanına ihtiyaç duymaz.
UNREACHABLE_DATABASE_URL = "postgresql+psycopg://kovan:kovan@127.0.0.1:1/kovan"
UNREACHABLE_QDRANT_URL = "http://127.0.0.1:1"

# Yalnızca testlerde kullanılan, gizli olmayan sabit anahtar.
TEST_JWT_SECRET = "test-jwt-secret-yalnizca-testlerde-kullanilir"


def make_test_settings(**overrides: Any) -> Settings:
    """Testler için ayarlar: Geliştiricinin `.env` dosyası okunmaz (`_env_file=None`).

    Böylece gerçek API anahtarı olan bir makinede bile testler aynı, güvenli ayarlarla çalışır.
    Ortam değişkenleri de okunduğu için yapay zeka ayarları açıkça "fake" ve anahtarsız verilir.
    """
    values: dict[str, Any] = {
        "database_url": UNREACHABLE_DATABASE_URL,
        "qdrant_url": UNREACHABLE_QDRANT_URL,
        "log_level": "WARNING",
        "chat_provider": "fake",
        "embedding_provider": "fake",
        "chat_api_key": None,
        "embedding_api_key": None,
        "jwt_secret": TEST_JWT_SECRET,
        "session_cookie_secure": False,
        "indexing_enabled": False,  # arka plan döngüsü testleri etkilemesin
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)


@dataclass
class FakeProbe:
    """`ReadinessProbe` port'unun test karşılığı."""

    name: str
    ready: bool

    def is_ready(self) -> bool:
        return self.ready


class FakePasswordHasher:
    """`PasswordHasher` port'unun test karşılığı: Hash'i okunabilir tutar."""

    def hash(self, password: str) -> str:
        return f"hashed:{password}"

    def verify(self, password_hash: str, password: str) -> bool:
        return password_hash == self.hash(password)


class FakeSessionTokenService:
    """`SessionTokenService` port'unun test karşılığı: Token, kullanıcı kimliğini açıkça taşır."""

    prefix = "token:"

    def issue(self, user_id: UUID) -> str:
        return f"{self.prefix}{user_id}"

    def read(self, token: str) -> UUID:
        if not token.startswith(self.prefix):
            raise AuthenticationError("Oturum geçersiz.")
        return UUID(token.removeprefix(self.prefix))


@dataclass
class InMemoryUserRepository:
    """`UserRepository` port'unun bellekte çalışan test karşılığı."""

    users: list[User] = field(default_factory=list)

    def add(self, *, user_id: UUID, email: str, display_name: str, password_hash: str) -> User:
        if any(user.email == email for user in self.users):
            raise ConflictError("Bu e-posta zaten kayıtlı.", code="EMAIL_TAKEN")
        user = User(user_id, email, display_name, password_hash, datetime.now(UTC))
        self.users.append(user)
        return user

    def get_by_email(self, email: str) -> User | None:
        return next((user for user in self.users if user.email == email), None)

    def get_by_id(self, user_id: UUID) -> User | None:
        return next((user for user in self.users if user.id == user_id), None)


@dataclass
class FakeRetriever:
    """`ChunkRetriever`'ın test karşılığı: verilen parçaları döner, çağrıları kaydeder."""

    chunks: list[RetrievedChunk] = field(default_factory=list)
    calls: list[tuple[UUID, str, int]] = field(default_factory=list)

    def retrieve(self, *, owner_id: UUID, query: str, limit: int) -> list[RetrievedChunk]:
        self.calls.append((owner_id, query, limit))
        return self.chunks[:limit]


@dataclass
class InMemoryPageTransactions:
    """`PageTransactions` ve `PageRepository` port'larının bellekte çalışan test karşılığı.

    SQL deposunun kurallarını taklit eder: Başkasının ya da silinmiş sayfası görünmez (R-04),
    sürüm eskiyse kayıt reddedilir (R-07), silme alt sayfaları da kapsar (R-08). İşlem hatayla
    biterse yapılan değişiklikler geri alınır. Ağaçta kardeşler başlığa göre sıralanır; SQL'deki
    Türkçe sıralama burada yoktur, onu entegrasyon testleri sınar.
    """

    pages: dict[UUID, Page] = field(default_factory=dict)

    @contextmanager
    def begin(self) -> Iterator["InMemoryPageTransactions"]:
        snapshot = dict(self.pages)
        try:
            yield self
        except BaseException:
            self.pages = snapshot
            raise

    def add(self, page: Page) -> None:
        self.pages[page.id] = page

    def get(self, *, owner_id: UUID, page_id: UUID) -> Page | None:
        page = self.pages.get(page_id)
        if page is None or page.owner_id != owner_id or page.deleted_at is not None:
            return None
        return page

    def update(self, page: Page, *, expected_version: int) -> None:
        current = self.get(owner_id=page.owner_id, page_id=page.id)
        if current is None or current.version != expected_version:
            raise version_conflict()
        self.pages[page.id] = page

    def delete_tree(self, *, owner_id: UUID, page_id: UUID, now: datetime) -> int:
        if self.get(owner_id=owner_id, page_id=page_id) is None:
            return 0  # SQL deposu gibi: başkasının ya da silinmiş sayfasına dokunulmaz
        doomed = [page_id]
        for current_id in doomed:  # liste büyüdükçe alt sayfalar da dolaşılır
            doomed.extend(page.id for page in self._live(owner_id) if page.parent_id == current_id)
        for doomed_id in doomed:
            page = self.pages[doomed_id]
            self.pages[doomed_id] = replace(page, deleted_at=now, version=page.version + 1)
        return len(doomed)

    def tree(self, *, owner_id: UUID, limit: int) -> list[TreeNode]:
        live = sorted(self._live(owner_id), key=lambda page: page.title.casefold())
        parent_ids = {page.parent_id for page in live}
        return [
            TreeNode(page.id, page.parent_id, page.title, page.id in parent_ids)
            for page in live[:limit]
        ]

    def breadcrumbs(self, *, owner_id: UUID, page_id: UUID) -> list[PageRef]:
        crumbs: list[PageRef] = []
        page = self.get(owner_id=owner_id, page_id=page_id)
        while page is not None and page.parent_id is not None:
            page = self.get(owner_id=owner_id, page_id=page.parent_id)
            if page is not None:
                crumbs.insert(0, PageRef(page.id, page.title))
        return crumbs

    def _live(self, owner_id: UUID) -> list[Page]:
        return [
            page
            for page in self.pages.values()
            if page.owner_id == owner_id and page.deleted_at is None
        ]
