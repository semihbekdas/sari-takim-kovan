"""ChatService: sahte parça getirici ve sahte dil modeliyle (gerçek API çağrılmaz)."""

from collections.abc import Sequence
from uuid import uuid4

import pytest

from kovan.application.chat_service import CANNOT_ANSWER, ChatService
from kovan.application.errors import ExternalServiceError
from kovan.application.ports.ai import ChatCompletion, ChatMessage, ChatModel, FinishReason
from kovan.application.ports.retrieval import RetrievedChunk
from kovan.application.prompting import NOT_FOUND_ANSWER
from kovan.infrastructure.ai.fake import FakeChatModel
from tests.fakes import FakeRetriever

AYSE = uuid4()
PAGE = uuid4()


def _chunk(score: float, text: str = "3NF'de geçişli bağımlılık kaldırılır.") -> RetrievedChunk:
    return RetrievedChunk(PAGE, "Veritabanı Dersi", "Veritabanı › Normalizasyon", text, score)


def _service(retriever: FakeRetriever, model: ChatModel) -> ChatService:
    return ChatService(retriever, model, top_k=6, max_tokens=4096)


@pytest.mark.ac("AC-11.2")
def test_chat_without_relevant_chunks_does_not_call_llm() -> None:
    # Parça getirici eşik üstü parça bulamadı (eşik RetrievalService'te uygulanır).
    model = FakeChatModel()
    service = _service(FakeRetriever([]), model)

    answer = service.answer(owner_id=AYSE, question="Ankara'nın nüfusu kaç?")

    assert answer.answer == NOT_FOUND_ANSWER
    assert answer.found is False
    assert model.calls == []


@pytest.mark.ac("AC-11.1")
def test_chat_answer_contains_valid_citations() -> None:
    model = FakeChatModel(reply="Geçişli bağımlılık kaldırılır [1].")

    answer = _service(FakeRetriever([_chunk(0.9)]), model).answer(owner_id=AYSE, question="3NF?")

    assert answer.found is True
    assert answer.answer == "Geçişli bağımlılık kaldırılır [1]."
    assert [(c.index, c.page_id, c.heading_path) for c in answer.citations] == [
        (1, PAGE, "Veritabanı › Normalizasyon")
    ]


@pytest.mark.ac("AC-11.3")
def test_chat_retrieves_only_for_the_asking_user() -> None:
    retriever = FakeRetriever([_chunk(0.9)])

    _service(retriever, FakeChatModel(reply="Cevap [1].")).answer(owner_id=AYSE, question="3NF?")

    assert retriever.calls == [(AYSE, "3NF?", 6)]


def test_question_and_context_reach_the_model() -> None:
    model = FakeChatModel(reply="Cevap [1].")

    _service(FakeRetriever([_chunk(0.9)]), model).answer(owner_id=AYSE, question="3NF nedir?")

    system, messages = model.calls[0]
    assert "YALNIZCA <context>" in system
    assert "3NF'de geçişli bağımlılık kaldırılır." in messages[0].content
    assert "Soru: 3NF nedir?" in messages[0].content


@pytest.mark.ac("AC-11.6")
def test_answer_without_any_valid_citation_is_not_shown() -> None:
    model = FakeChatModel(reply="Bence cevap budur [9].")

    answer = _service(FakeRetriever([_chunk(0.9)]), model).answer(owner_id=AYSE, question="?")

    assert (answer.answer, answer.citations, answer.found) == (NOT_FOUND_ANSWER, [], False)


@pytest.mark.parametrize(
    "reply",
    [
        "Sayfalarında bu konuda bilgi bulamadım. [1]",
        "Sayfalarında bu konuda bilgi bulamadım [1].",
    ],
)
def test_not_found_reply_with_a_citation_is_still_not_found(reply: str) -> None:
    # Model "bulamadım" deyip yine de kaynak eklerse arayüzde mesajın altında kaynak görünmemeli.
    model = FakeChatModel(reply=reply)

    answer = _service(FakeRetriever([_chunk(0.9)]), model).answer(owner_id=AYSE, question="?")

    assert (answer.answer, answer.citations, answer.found) == (NOT_FOUND_ANSWER, [], False)


class _EndingModel:
    """Belirli bir bitiş nedeniyle dönen sahte model (ret, token sınırı, boş cevap)."""

    def __init__(self, text: str, finish_reason: FinishReason) -> None:
        self._text = text
        self._finish_reason = finish_reason

    def complete(
        self, *, system: str, messages: Sequence[ChatMessage], max_tokens: int
    ) -> ChatCompletion:
        return ChatCompletion(self._text, "m", 10, 0, finish_reason=self._finish_reason)


@pytest.mark.parametrize(
    ("text", "finish_reason"),
    [("", "refusal"), ("Yarım kalan cevap [1", "length"), ("   ", "stop")],
)
def test_refused_cut_or_empty_answer_is_reported_without_sources(
    text: str, finish_reason: FinishReason
) -> None:
    model = _EndingModel(text, finish_reason)

    answer = _service(FakeRetriever([_chunk(0.9)]), model).answer(owner_id=AYSE, question="?")

    assert (answer.answer, answer.citations, answer.found) == (CANNOT_ANSWER, [], False)


class _DownModel:
    def complete(
        self, *, system: str, messages: Sequence[ChatMessage], max_tokens: int
    ) -> ChatCompletion:
        raise ExternalServiceError(
            "Yapay zeka servisine şu an ulaşılamıyor.", code="AI_SERVICE_UNAVAILABLE"
        )


def test_ai_outage_propagates_as_external_service_error() -> None:
    # 503 ve kullanıcı mesajı (AC-11.5) adaptör testinde ve POST /chat kabul testinde doğrulanır.
    with pytest.raises(ExternalServiceError):
        _service(FakeRetriever([_chunk(0.9)]), _DownModel()).answer(owner_id=AYSE, question="?")
