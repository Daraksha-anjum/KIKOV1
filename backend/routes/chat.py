from fastapi import APIRouter, HTTPException
from models.schemas import ChatRequest, ChatResponse
from services.conversation import ConversationService

router = APIRouter()
conversation_service = ConversationService()


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    if not request.message or not request.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    print(f"[TRACE 1 - HTTP RECEIVE] POST /chat received message: '{request.message.strip()}'", flush=True)
    reply = conversation_service.process_user_message(request.message)
    return ChatResponse(reply=reply)
