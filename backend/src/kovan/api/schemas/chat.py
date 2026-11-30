from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, StringConstraints

from kovan.application.chat_service import ChatAnswer


class ChatRequest(BaseModel):
    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)
    ]


class CitationResponse(BaseModel):
    index: int
    page_id: UUID  # arayüz kaynağı bu sayfaya bağlar (AC-11.1)
    page_title: str
    heading_path: str


class ChatAnswerResponse(BaseModel):
    answer: str
    citations: list[CitationResponse]
    found: bool  # false → `answer` sabit bir bilgi mesajıdır ("bulamadım" / "üretilemedi")
    session_id: UUID | None = None  # Should: sohbet geçmişi (US-13) gelince dolar

    @classmethod
    def from_answer(cls, answer: ChatAnswer) -> "ChatAnswerResponse":
        return cls(
            answer=answer.answer,
            citations=[
                CitationResponse(
                    index=c.index,
                    page_id=c.page_id,
                    page_title=c.page_title,
                    heading_path=c.heading_path,
                )
                for c in answer.citations
            ],
            found=answer.found,
        )
