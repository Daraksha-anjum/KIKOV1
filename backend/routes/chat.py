from typing import Optional
from fastapi import APIRouter, HTTPException, Header, Request
from models.schemas import ChatRequest, ChatResponse
from services.conversation import ConversationService

router = APIRouter()
conversation_service = ConversationService()


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(
    request_body: ChatRequest,
    raw_request: Request,
    x_user_id: Optional[str] = Header(None, alias="X-User-ID")
):
    if not request_body.message or not request_body.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    user_id = x_user_id.strip() if (x_user_id and x_user_id.strip()) else "default_user"
    client_host = raw_request.client.host if raw_request.client else "unknown"

    print(f"[TRACE CHAT 1 - HTTP ROUTE] Received POST /chat from {client_host} | User ID: '{user_id}' | Message: '{request_body.message.strip()}' | Header X-User-ID: '{x_user_id}'", flush=True)

    try:
        reply = conversation_service.process_user_message(request_body.message, user_id=user_id)
        reply_safe = reply.encode('ascii', 'replace').decode('ascii')
        print(f"[TRACE CHAT ROUTE SUCCESS] User ID: '{user_id}' | Returning reply ({len(reply)} chars): '{reply_safe[:60]}...'", flush=True)
        return ChatResponse(reply=reply)
    except Exception as err:
        import traceback
        print(f"[TRACE CHAT ROUTE EXCEPTION] User ID: '{user_id}' | Error: {type(err).__name__}: {err}", flush=True)
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal chat processing error: {err}")
