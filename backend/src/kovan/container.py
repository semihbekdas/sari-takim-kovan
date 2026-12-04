"""Uygulama servislerinin tutulduğu kap.

`main.py` (composition root) doldurur; API katmanı `api/deps.py` üzerinden okur.
Böylece API katmanı infrastructure'ı hiç import etmez (ADR-001).
"""

from dataclasses import dataclass

from kovan.application.auth_service import AuthService
from kovan.application.chat_service import ChatService
from kovan.application.health import ReadinessService
from kovan.application.page_service import PageService
from kovan.application.ports.retrieval import ChunkRetriever
from kovan.application.search_service import SearchService


@dataclass(frozen=True)
class Container:
    readiness: ReadinessService
    auth: AuthService
    pages: PageService
    # Arama (#54) ve "Sayfalarına Sor" (#49) için parça getirme (architecture.md § 5.3).
    retrieval: ChunkRetriever
    search: SearchService
    chat: ChatService
    # Oturum çerezine `Secure` eklensin mi (ADR-008: prod'da evet).
    session_cookie_secure: bool = False
