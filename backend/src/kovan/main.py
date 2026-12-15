"""Composition root: Adaptörlerin seçilip servislere bağlandığı tek yer (ADR-001).

Çalıştırma:
    uv run uvicorn kovan.main:create_app --factory --reload

Uvicorn'un erişim logu kapalıdır (arama metni loga düşmesin); bkz. `logging_config.py`.
"""

from collections.abc import AsyncIterator, Callable
from contextlib import AbstractAsyncContextManager, AsyncExitStack, asynccontextmanager
from functools import partial

from fastapi import FastAPI
from qdrant_client import QdrantClient
from sqlalchemy import Engine

from kovan.api.body_limit import register_body_limit
from kovan.api.errors import register_error_handlers
from kovan.api.middleware import register_middleware
from kovan.api.routers import auth, chat, health, pages, search
from kovan.application.auth_service import SESSION_LIFETIME, AuthService
from kovan.application.chat_service import ChatService
from kovan.application.chunking import chunk_page
from kovan.application.health import ReadinessService
from kovan.application.indexing_service import IndexingService
from kovan.application.page_service import PageService
from kovan.application.ports.ai import EmbeddingProvider
from kovan.application.retrieval_service import RetrievalService
from kovan.application.search_service import SearchService
from kovan.config import Settings, load_settings
from kovan.container import Container
from kovan.infrastructure.ai.factory import build_chat_model, build_embedding_provider
from kovan.infrastructure.db.engine import create_db_engine
from kovan.infrastructure.db.live_pages import SqlLivePages
from kovan.infrastructure.db.page_repository import SqlPageTransactions
from kovan.infrastructure.db.pending_pages import SqlPendingPages
from kovan.infrastructure.db.probe import DatabaseProbe
from kovan.infrastructure.db.users import SqlUserRepository
from kovan.infrastructure.index_loop import running_index_loop
from kovan.infrastructure.security.argon2 import Argon2PasswordHasher
from kovan.infrastructure.security.jwt import JwtTokenService
from kovan.infrastructure.vector.qdrant_index import QdrantProbe, QdrantVectorIndex
from kovan.logging_config import configure_logging

API_PREFIX = "/api/v1"

Lifespan = Callable[[FastAPI], AbstractAsyncContextManager[None]]


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    configure_logging(settings.log_level)

    engine = create_db_engine(settings.database_url)
    qdrant = QdrantClient(
        url=settings.qdrant_url,
        timeout=settings.qdrant_timeout_seconds,
        check_compatibility=False,  # açılışta Qdrant'a bağlanmaya çalışmasın
    )
    # Embedding ve vektör indeksi hem aramada hem indekslemede aynı nesnelerdir. Gerçek sağlayıcı
    # seçili ve anahtar boşsa uygulama açılırken anlaşılır bir hatayla durur.
    embeddings = build_embedding_provider(settings)
    vector_index = QdrantVectorIndex(qdrant, dimension=settings.embedding_dim)
    container = _build_container(settings, engine, qdrant, embeddings, vector_index)
    indexing = IndexingService(
        SqlPendingPages(engine),
        partial(chunk_page, max_chars=settings.chunk_max_chars),
        embeddings,
        vector_index,
        settle_seconds=settings.index_settle_seconds,
    )

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        # Kapanışta adımlar ters sırayla çalışır: önce indeksleme döngüsü durur, sonra veritabanı
        # ve Qdrant bağlantıları kapanır. Biri hata verse bile diğerleri yine çalışır.
        async with AsyncExitStack() as on_shutdown:
            on_shutdown.callback(qdrant.close)
            on_shutdown.callback(engine.dispose)
            if settings.indexing_enabled:
                await on_shutdown.enter_async_context(running_index_loop(indexing.run_once))
            yield

    return _build_app(container, lifespan)


def _build_container(
    settings: Settings,
    engine: Engine,
    qdrant: QdrantClient,
    embeddings: EmbeddingProvider,
    vector_index: QdrantVectorIndex,
) -> Container:
    """API'nin kullandığı servisler; her port burada somut adaptörüne bağlanır."""
    retrieval = RetrievalService(
        embeddings, vector_index, SqlLivePages(engine), min_score=settings.search_min_score
    )
    return Container(
        readiness=ReadinessService([DatabaseProbe(engine), QdrantProbe(qdrant)]),
        auth=AuthService(
            SqlUserRepository(engine),
            Argon2PasswordHasher(),
            JwtTokenService(settings.jwt_secret.get_secret_value(), SESSION_LIFETIME),
        ),
        pages=PageService(SqlPageTransactions(engine)),
        search=SearchService(retrieval),
        chat=ChatService(
            retrieval,
            build_chat_model(settings),
            top_k=settings.rag_top_k,
            max_tokens=settings.chat_max_tokens,
        ),
        session_cookie_secure=settings.session_cookie_secure,
    )


def _build_app(container: Container, lifespan: Lifespan) -> FastAPI:
    """FastAPI uygulaması: ara katmanlar, hata işleyicileri ve router'lar."""
    app = FastAPI(
        title="Kovan API",
        version="0.1.0",
        lifespan=lifespan,
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        redoc_url=None,
    )
    app.state.container = container
    # Son eklenen ara katman en dıştadır: 413 yanıtı da `request_id` alır ve loglanır.
    register_body_limit(app)
    register_middleware(app)
    register_error_handlers(app)
    app.include_router(health.router, prefix=API_PREFIX)
    app.include_router(auth.router, prefix=API_PREFIX)
    app.include_router(pages.router, prefix=API_PREFIX)
    app.include_router(search.router, prefix=API_PREFIX)
    app.include_router(chat.router, prefix=API_PREFIX)
    return app
