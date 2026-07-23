import asyncio
import os
from datetime import datetime
from typing import List, Dict, Any
from services.cal import CALService
from services.device_service import DeviceService
from services.pie_db import update_moment_status

# Optional Firebase Admin SDK import
try:
    import firebase_admin
    from firebase_admin import credentials, messaging
    FIREBASE_ADMIN_AVAILABLE = True
except ImportError:
    FIREBASE_ADMIN_AVAILABLE = False


class NotificationDeliveryEngine:
    """
    Dedicated Backend Notification Delivery Engine.
    Periodically evaluates due Companion Moments from CAL and delivers push payloads via FCM.
    """

    def __init__(self):
        self.cal_service = CALService()
        self.device_service = DeviceService()
        self.firebase_initialized = False
        self._init_firebase_admin()

    def _init_firebase_admin(self):
        """Initializes Firebase Admin SDK if service account key is available."""
        if not FIREBASE_ADMIN_AVAILABLE:
            print("[NotificationEngine] firebase_admin SDK not installed. Running in simulation mode.")
            return

        service_account_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "backend/firebase_service_account.json")
        if os.path.exists(service_account_path) and not firebase_admin._apps:
            try:
                cred = credentials.Certificate(service_account_path)
                firebase_admin.initialize_app(cred)
                self.firebase_initialized = True
                print("[NotificationEngine] Firebase Admin SDK initialized successfully.")
            except Exception as e:
                print(f"[NotificationEngine Warning] Firebase Admin init failed: {e}")
        else:
            print("[NotificationEngine] Running in FCM Dev Simulation mode (no service account JSON).")

    def deliver_due_notifications(self) -> Dict[str, Any]:
        """
        Evaluates active due Companion Moments and delivers FCM push notifications.
        """
        active_moments = self.cal_service.evaluate_companion_moments()
        device_tokens = self.device_service.get_active_device_tokens()

        delivered_count = 0
        timestamp = datetime.utcnow().isoformat()

        for moment in active_moments:
            # Deliver high and medium priority active moments
            if moment.get('status') in ('ACTIVE', 'DELIVERED'):
                title = "💜 KIKO"
                body = moment.get('message', 'Your companion is right here with you.')
                moment_id = moment['id']
                action_prompt = moment.get('action_prompt', '')

                # 1. Attempt FCM Push Delivery if devices registered & Firebase Admin active
                if self.firebase_initialized and device_tokens and FIREBASE_ADMIN_AVAILABLE:
                    for token in device_tokens:
                        try:
                            msg = messaging.Message(
                                notification=messaging.Notification(title=title, body=body),
                                data={
                                    "moment_id": moment_id,
                                    "action_prompt": action_prompt,
                                    "type": moment.get('type', 'check_in'),
                                },
                                token=token,
                            )
                            messaging.send(msg)
                            delivered_count += 1
                        except Exception as err:
                            print(f"[NotificationEngine] FCM send error for token {token[:10]}...: {err}")

                # 2. Simulation & Feed Delivery Logging
                print(f"[NotificationEngine Delivery Log @ {timestamp}] Evaluated Moment '{moment['title']}' (ID: {moment_id}) -> {len(device_tokens)} devices registered.")

        return {
            "status": "success",
            "evaluated_moments": len(active_moments),
            "delivered_pushes": delivered_count,
            "registered_devices": len(device_tokens)
        }


# Background Scheduler Loop
async def run_background_notification_scheduler():
    """Independent background scheduler running periodically on FastAPI startup."""
    engine = NotificationDeliveryEngine()
    print("[BackgroundScheduler] Companion Notification Scheduler loop started.")
    while True:
        try:
            engine.deliver_due_notifications()
        except Exception as e:
            print(f"[BackgroundScheduler Warning] Scheduler error: {e}")
        # Run evaluation every 60 seconds
        await asyncio.sleep(60)
