from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from services.device_service import DeviceService

router = APIRouter()
device_service = DeviceService()


class DeviceRegistrationRequest(BaseModel):
    device_token: str = Field(..., description="FCM Registration Token")
    platform: Optional[str] = Field("web", description="Platform: web, android, ios")
    app_version: Optional[str] = Field("1.0.0", description="App version string")


@router.post("/device/register")
async def register_device(request: DeviceRegistrationRequest):
    """
    Registers or updates a user device token for FCM notifications.
    """
    if not request.device_token.strip():
        raise HTTPException(status_code=400, detail="Device token cannot be empty")

    device = device_service.register_device(
        device_token=request.device_token.strip(),
        platform=request.platform or "web",
        app_version=request.app_version or "1.0.0"
    )

    return {"message": "Device registered successfully", "device": device}
