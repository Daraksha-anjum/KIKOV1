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


@router.get("/debug/db-inspect")
async def inspect_production_db():
    """
    Temporary debug endpoint exposing production SQLite database tables running on Render.
    Exposes: user_devices, memories, companion_moments, notification_history.
    """
    from services.pie_db import get_db_connection
    with get_db_connection() as conn:
        conn.row_factory = lambda cursor, row: {col[0]: row[idx] for idx, col in enumerate(cursor.description)}
        cursor = conn.cursor()

        memories = cursor.execute("SELECT * FROM memories ORDER BY created_at DESC LIMIT 10").fetchall()
        moments = cursor.execute("SELECT * FROM companion_moments ORDER BY created_at DESC LIMIT 10").fetchall()
        devices = cursor.execute("SELECT * FROM user_devices ORDER BY created_at DESC LIMIT 10").fetchall()
        history = cursor.execute("SELECT * FROM notification_history ORDER BY sent_at DESC LIMIT 10").fetchall()

        return {
            "environment": "Render Production Instance",
            "user_devices": devices,
            "memories": memories,
            "companion_moments": moments,
            "notification_history": history,
        }
