"""POST /chat kabul testleri (US-11).

Parça getirici ve dil modeli sahtedir; oturum sabit bir test kullanıcısıyla verilir, böylece
veritabanı gerekmez. Parça getirmenin kendisi (eşik, silinmiş sayfa, sahiplik)
`test_retrieval_service.py` ve `test_retrieval.py`'de test edilir.
"""

from collections.abc import Sequence
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from kovan.api.deps import get_chat_service, get_current_user
from kovan.application.chat_service import ChatService
from kovan.application.errors import ExternalServiceError
from kovan.application.ports.ai import ChatCompletion, ChatMessage, ChatModel
from kovan.application.ports.retrieval import RetrievedChunk
from kovan.application.prompting import NOT_FOUND_ANSWER
from kovan.domain.users import User
from kovan.infrastructure.ai.errors import AI_SERVICE_MESSAGE, AI_SERVICE_UNAVAILABLE
from kovan.infrastructure.ai.fake import FakeChatModel
from tests.fakes import FakeRetriever

CHAT_URL = "/api/v1/chat"
AYSE = User(uuid4(), "ayse@ornek.com", "Ayşe", "$argon2id$test", datetime(2026, 11, 30, tzinfo=UTC))
PAGE = uuid4()
CHUNK = RetrievedChunk(
    PAGE, "Veritabanı", "Veritabanı › Normalizasyon", "3NF'de geçişli bağımlılık kaldırılır.", 0.9
)


class DownModel:
    def complete(
        self, *, system: str, messages: Sequence[ChatMessage], max_tokens: int
    ) -> ChatCompletion:
        raise ExternalServiceError(AI_SERVICE_MESSAGE, code=AI_SERVICE_UNAVAILABLE)


def signed_in(app: FastAPI, retriever: FakeRetriever, model: ChatModel) -> TestClient:
    app.dependency_overrides[get_current_user] = lambda: AYSE
    app.dependency_overrides[get_chat_service] = lambda: ChatService(
        retriever, model, top_k=6, max_tokens=1024
    )
    return TestClient(app, raise_server_exceptions=False)


@pytest.mark.ac("AC-11.1")
def test_answer_cites_the_page_it_came_from(app: FastAPI) -> None:
    model = FakeChatModel(reply="3NF'de geçişli bağımlılık kaldırılır [1].")
    client = signed_in(app, FakeRetriever([CHUNK]), model)

    response = client.post(CHAT_URL, json={"question": "3NF neyi kaldırır?"})

    assert response.status_code == 200
    assert response.json() == {
        "answer": "3NF'de geçişli bağımlılık kaldırılır [1].",
        "citations": [
            {
                "index": 1,
                "page_id": str(PAGE),
                "page_title": "Veritabanı",
                "heading_path": "Veritabanı › Normalizasyon",
            }
        ],
        "found": True,
        "session_id": None,
    }


@pytest.mark.ac("AC-11.2")
def test_without_relevant_notes_answers_not_found_without_calling_the_model(app: FastAPI) -> None:
    model = FakeChatModel()
    retriever = FakeRetriever([])  # eşik üstü parça yok
    client = signed_in(app, retriever, model)

    response = client.post(CHAT_URL, json={"question": "Ankara'nın nüfusu kaç?"})

    assert response.status_code == 200
    assert response.json()["answer"] == NOT_FOUND_ANSWER
    assert (response.json()["found"], response.json()["citations"]) == (False, [])
    assert model.calls == []
    assert retriever.calls == [(AYSE.id, "Ankara'nın nüfusu kaç?", 6)]


@pytest.mark.ac("AC-11.5")
def test_ai_outage_returns_503_with_a_clear_message(app: FastAPI) -> None:
    client = signed_in(app, FakeRetriever([CHUNK]), DownModel())

    response = client.post(CHAT_URL, json={"question": "3NF neyi kaldırır?"})

    assert response.status_code == 503
    error = response.json()["error"]
    assert (error["code"], error["message"]) == (AI_SERVICE_UNAVAILABLE, AI_SERVICE_MESSAGE)


@pytest.mark.parametrize("question", ["", "   ", "a" * 1001])
def test_question_must_be_1_to_1000_characters(app: FastAPI, question: str) -> None:
    model = FakeChatModel()
    client = signed_in(app, FakeRetriever([CHUNK]), model)

    response = client.post(CHAT_URL, json={"question": question})

    assert response.status_code == 422
    assert model.calls == []


@pytest.mark.ac("AC-02.4")
def test_chat_requires_a_session(client: TestClient) -> None:
    assert client.post(CHAT_URL, json={"question": "3NF?"}).status_code == 401
