from fastapi import APIRouter
from services.scheduler import scheduler_instance
from services.firebase_admin import FirebaseAdminService
from services.device_service import DeviceService
from services.pie_db import get_pending_moments_count, get_last_delivery_info

router = APIRouter()
firebase_admin = FirebaseAdminService()
device_service = DeviceService()


@router.get("/scheduler/status")
async def get_scheduler_status():
    """
    Returns real-time status of the notification scheduler and Firebase Admin pipeline.
    """
    devices = device_service.get_active_device_tokens()
    pending_count = get_pending_moments_count()
    last_delivery = get_last_delivery_info()

    return {
        "scheduler_running": scheduler_instance.is_running,
        "firebase_admin_connected": firebase_admin.is_connected,
        "firebase_admin_has_credentials": firebase_admin.has_credentials,
        "registered_devices_count": len(devices),
        "pending_moments_count": pending_count,
        "last_check_time": scheduler_instance.last_check_time,
        "last_delivery_info": last_delivery,
    }


@router.post("/scheduler/force-check")
async def force_scheduler_check():
    """
    Developer trigger: Immediately evaluates due Companion Moments and delivers push notifications.
    """
    result = scheduler_instance.evaluate_and_deliver_due_moments()
    return {"message": "Force notification check completed", "result": result}
