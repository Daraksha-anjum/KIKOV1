import asyncio
from datetime import datetime
from typing import Dict, Any, List, Optional
from services.cal import CALService
from services.device_service import DeviceService
from services.firebase_admin import FirebaseAdminService
from services.pie_db import update_moment_status, record_notification_delivery, get_pending_moments_count, get_last_delivery_info


from services.pie import get_local_now


class NotificationScheduler:
    """
    Automatic Background Notification Scheduler.
    Evaluates active due moments, sends real FCM notifications via FirebaseAdminService,
    prevents duplicates, and logs actual Firebase Message IDs to notification_history.
    """

    def __init__(self):
        self.cal_service = CALService()
        self.device_service = DeviceService()
        self.firebase_admin = FirebaseAdminService()
        self.is_running = False
        self.last_check_time: Optional[str] = None

    def evaluate_and_deliver_due_moments(self) -> Dict[str, Any]:
        """
        Evaluates active due Companion Moments and delivers push notifications to registered devices.
        """
        now_iso = datetime.utcnow().isoformat()
        self.last_check_time = now_iso

        active_moments = self.cal_service.evaluate_companion_moments()
        device_tokens = self.device_service.get_active_device_tokens()

        delivered_count = 0
        delivery_results = []

        for moment in active_moments:
            status = moment.get('status')
            scheduled_for = moment.get('scheduled_for')

            if status == 'ACTIVE':
                is_due = True
                if scheduled_for:
                    try:
                        sched_dt = datetime.fromisoformat(scheduled_for).replace(tzinfo=None)
                        now_local = get_local_now().replace(tzinfo=None)
                        if sched_dt > now_local:
                            is_due = False
                    except ValueError:
                        pass

                if is_due:
                    moment_id = moment['id']
                    title = "💜 KIKO"
                    body = moment.get('message', 'Your companion is right here with you.')
                    action_prompt = moment.get('action_prompt', '')

                    payload_data = {
                        "moment_id": moment_id,
                        "action_prompt": action_prompt,
                        "type": moment.get('type', 'check_in'),
                        "deep_link": f"/chat?moment={moment_id}"
                    }

                    if device_tokens:
                        for token in device_tokens:
                            fcm_result = self.firebase_admin.send_fcm_notification(
                                device_token=token,
                                title=title,
                                body=body,
                                data=payload_data
                            )

                            if fcm_result.get('success'):
                                delivered_count += 1
                                record_notification_delivery(moment_id, token, "DELIVERED")
                                delivery_results.append({
                                    "moment_id": moment_id,
                                    "device_token": token[:15] + "...",
                                    "message_id": fcm_result.get('message_id'),
                                    "status": "DELIVERED"
                                })
                            else:
                                record_notification_delivery(moment_id, token, "FAILED")
                                delivery_results.append({
                                    "moment_id": moment_id,
                                    "device_token": token[:15] + "...",
                                    "error": fcm_result.get('error'),
                                    "status": "FAILED"
                                })
                    else:
                        print(f"[NotificationScheduler] Due moment '{moment['title']}' ready but no device tokens registered yet.")

                    update_moment_status(moment_id, 'DELIVERED')

        return {
            "status": "success",
            "evaluated_moments": len(active_moments),
            "delivered_count": delivered_count,
            "registered_devices": len(device_tokens),
            "last_check_time": now_iso,
            "results": delivery_results
        }


# Global singleton instance
scheduler_instance = NotificationScheduler()


async def start_scheduler_loop():
    scheduler_instance.is_running = True
    print("[NotificationScheduler] Background notification scheduler loop started.")
    while scheduler_instance.is_running:
        try:
            scheduler_instance.evaluate_and_deliver_due_moments()
        except Exception as err:
            print(f"[NotificationScheduler Error] Loop error: {err}")
        await asyncio.sleep(30)


def stop_scheduler_loop():
    scheduler_instance.is_running = False
    print("[NotificationScheduler] Background notification scheduler loop stopped.")
