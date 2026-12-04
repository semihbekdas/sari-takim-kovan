"""Sayfalarına Sor (US-11): Soruya, kullanıcının yalnızca kendi notlarından kaynaklı cevap."""

from typing import Annotated

from fastapi import APIRouter, Depends

from kovan.api.deps import CurrentUser, get_chat_service
from kovan.api.schemas.chat import ChatAnswerResponse, ChatRequest
from kovan.application.chat_service import ChatService

router = APIRouter(prefix="/chat", tags=["chat"])

Service = Annotated[ChatService, Depends(get_chat_service)]


@router.post("")
def ask(body: ChatRequest, user: CurrentUser, service: Service) -> ChatAnswerResponse:
    """İlgili not yoksa model çağrılmadan "bulamadım" (AC-11.2); model kapalıysa 503 (AC-11.5)."""
    return ChatAnswerResponse.from_answer(service.answer(owner_id=user.id, question=body.question))
