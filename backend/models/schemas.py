from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(..., description="User's input message to KIKO")


class ChatResponse(BaseModel):
    reply: str = Field(..., description="KIKO's companion response")
