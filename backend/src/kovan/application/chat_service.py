"""'Sayfalarına Sor' (RAG) servisi (docs/architecture.md § 5.4, US-11, R-13).

Akış: İlgili parçaları getir (eşik ve silinmiş sayfa elemesi `RetrievalService`'te) → parça yoksa
modeli hiç çağırmadan "bulamadım" de → talimatı hazırla → modele sor → cevaptaki kaynakları
sayfalara eşle.
`found` yalnızca cevap en az bir geçerli kaynağa dayanıyorsa `True`'dur.
"""

from dataclasses import dataclass
from uuid import UUID

from kovan.application.ports.ai import ChatCompletion, ChatModel
from kovan.application.ports.retrieval import ChunkRetriever, RetrievedChunk
from kovan.application.prompting import (
    NOT_FOUND_ANSWER,
    ContextChunk,
    build_prompt,
    clean_citations,
)

# Model cevap vermeyi reddettiğinde, boş cevap döndüğünde veya token sınırında kesildiğinde.
CANNOT_ANSWER = "Bu soruya cevap üretilemedi."


@dataclass(frozen=True)
class Citation:
    index: int
    page_id: UUID
    page_title: str
    heading_path: str


@dataclass(frozen=True)
class ChatAnswer:
    answer: str
    citations: list[Citation]
    found: bool


class ChatService:
    def __init__(
        self,
        retriever: ChunkRetriever,
        chat_model: ChatModel,
        *,
        top_k: int,
        max_tokens: int,
    ) -> None:
        self._retriever = retriever
        self._chat_model = chat_model
        self._top_k = top_k
        self._max_tokens = max_tokens

    def answer(self, *, owner_id: UUID, question: str) -> ChatAnswer:
        chunks = list(
            self._retriever.retrieve(owner_id=owner_id, query=question, limit=self._top_k)
        )
        if not chunks:
            # R-13: İlgili not yoksa model çağrılmaz (uydurma riski ve gereksiz maliyet yok).
            return ChatAnswer(NOT_FOUND_ANSWER, [], found=False)

        numbered = dict(enumerate(chunks, start=1))
        completion = self._ask(question, numbered)
        if completion.finish_reason != "stop" or not completion.text.strip():
            return ChatAnswer(CANNOT_ANSWER, [], found=False)

        text, used = clean_citations(completion.text, numbered.keys())
        if not used or text.startswith(NOT_FOUND_ANSWER.rstrip(".")):
            # R-13: Kaynak göstermeyen bir cevabın notlara dayandığı kanıtlanamaz; verilmez.
            # Model "bulamadım" deyip yine de kaynak eklediyse de cevap bulunamamış sayılır.
            return ChatAnswer(NOT_FOUND_ANSWER, [], found=False)
        return ChatAnswer(text, [_citation(i, numbered[i]) for i in used], found=True)

    def _ask(self, question: str, numbered: dict[int, RetrievedChunk]) -> ChatCompletion:
        context = [ContextChunk(i, chunk.heading_path, chunk.text) for i, chunk in numbered.items()]
        system, messages = build_prompt(question, context)
        return self._chat_model.complete(
            system=system, messages=messages, max_tokens=self._max_tokens
        )


def _citation(index: int, chunk: RetrievedChunk) -> Citation:
    return Citation(index, chunk.page_id, chunk.page_title, chunk.heading_path)
