from typing import Optional
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, Field
from services.device_service import DeviceService

router = APIRouter()
device_service = DeviceService()


class DeviceRegistrationRequest(BaseModel):
    device_token: str = Field(..., description="FCM Registration Token")
    platform: Optional[str] = Field("web", description="Platform: web, android, ios")
    app_version: Optional[str] = Field("1.0.0", description="App version string")
    user_id: Optional[str] = Field(None, description="Optional user ID string")


@router.post("/device/register")
async def register_device(
    request: DeviceRegistrationRequest,
    x_user_id: Optional[str] = Header(None, alias="X-User-ID")
):
    """
    Registers or updates a user device token for FCM notifications.
    """
    if not request.device_token.strip():
        raise HTTPException(status_code=400, detail="Device token cannot be empty")

    user_id = (request.user_id or x_user_id or "").strip() or "default_user"

    device = device_service.register_device(
        device_token=request.device_token.strip(),
        platform=request.platform or "web",
        app_version=request.app_version or "1.0.0",
        user_id=user_id
    )

    return {"message": "Device registered successfully", "device": device}
