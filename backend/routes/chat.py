from typing import Optional
from fastapi import APIRouter, HTTPException, Header
from models.schemas import ChatRequest, ChatResponse
from services.conversation import ConversationService

router = APIRouter()
conversation_service = ConversationService()


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(
    request: ChatRequest,
    x_user_id: Optional[str] = Header(None, alias="X-User-ID")
):
    if not request.message or not request.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    user_id = x_user_id.strip() if (x_user_id and x_user_id.strip()) else "default_user"

    print(f"[TRACE 1 - HTTP RECEIVE] User: '{user_id}' | POST /chat received message: '{request.message.strip()}'", flush=True)
    reply = conversation_service.process_user_message(request.message, user_id=user_id)
    return ChatResponse(reply=reply)
