import asyncio
from datetime import datetime
from typing import Dict, Any, List, Optional
from services.cal import CALService
from services.device_service import DeviceService
from services.firebase_admin import FirebaseAdminService
from services.pie_db import update_moment_status, record_notification_delivery, get_pending_moments_count, get_last_delivery_info


from services.pie import get_local_now


from services.notification_formatter import format_companion_notification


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

        print(f"[TRACE 6 - SCHEDULER HEARTBEAT @ {now_iso}] Evaluated {len(active_moments)} active moments across all users.", flush=True)

        delivered_count = 0
        delivery_results = []

        for moment in active_moments:
            status = moment.get('status')
            scheduled_for = moment.get('scheduled_for')
            moment_user_id = moment.get('user_id', 'default_user')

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
                    title, body = format_companion_notification(moment)
                    action_prompt = moment.get('action_prompt', '')
                    device_tokens = self.device_service.get_active_device_tokens(moment_user_id)

                    title_safe = title.encode('ascii', 'replace').decode('ascii')
                    print(f"[TRACE 7 - DUE MOMENT SELECTED] Moment ID: {moment_id}, User: {moment_user_id}, Title: '{title_safe}', Body: '{body}', Scheduled For: {scheduled_for}, Status: {status}", flush=True)

                    payload_data = {
                        "moment_id": moment_id,
                        "action_prompt": action_prompt,
                        "type": moment.get('type', 'check_in'),
                        "deep_link": f"/chat?moment={moment_id}"
                    }

                    moment_delivered_successfully = False
                    if device_tokens:
                        masked_tokens = [t[:15] + "..." for t in device_tokens]
                        print(f"[TRACE 8 - DEVICE TOKENS LOADED] User: {moment_user_id}, Total Tokens: {len(device_tokens)}, Tokens: {masked_tokens}", flush=True)
                        for token in device_tokens:
                            title_log = title.encode('ascii', 'replace').decode('ascii')
                            body_log = body.encode('ascii', 'replace').decode('ascii')
                            print(f"[TRACE 9 - FCM SEND ATTEMPT] Moment ID: {moment_id}, User: {moment_user_id}, Token: {token[:15]}..., Title: '{title_log}', Body: '{body_log[:30]}...'", flush=True)
                            fcm_result = self.firebase_admin.send_fcm_notification(
                                device_token=token,
                                title=title,
                                body=body,
                                data=payload_data
                            )
                            print(f"[TRACE 10 - FCM RESPONSE] Moment ID: {moment_id}, Success: {fcm_result.get('success')}, Message ID: {fcm_result.get('message_id')}, Error: {fcm_result.get('error')}", flush=True)

                            if fcm_result.get('success'):
                                delivered_count += 1
                                moment_delivered_successfully = True
                                record_notification_delivery(moment_id, token, "DELIVERED", user_id=moment_user_id)
                                print(f"[TRACE 11 - HISTORY INSERTED] Recorded status DELIVERED for moment {moment_id} (User: {moment_user_id})", flush=True)
                                delivery_results.append({
                                    "moment_id": moment_id,
                                    "user_id": moment_user_id,
                                    "device_token": token[:15] + "...",
                                    "message_id": fcm_result.get('message_id'),
                                    "status": "DELIVERED"
                                })
                            else:
                                err_msg = fcm_result.get('error', '')
                                record_notification_delivery(moment_id, token, "FAILED", user_id=moment_user_id)
                                print(f"[TRACE 11 - HISTORY INSERTED] Recorded status FAILED for moment {moment_id} (User: {moment_user_id})", flush=True)
                                delivery_results.append({
                                    "moment_id": moment_id,
                                    "user_id": moment_user_id,
                                    "device_token": token[:15] + "...",
                                    "error": err_msg,
                                    "status": "FAILED"
                                })
                                # Prune expired or invalid registration tokens automatically
                                if "not a valid FCM registration token" in err_msg or "UNREGISTERED" in err_msg:
                                    self.device_service.remove_invalid_token(token)
                    else:
                        title_safe = moment['title'].encode('ascii', 'replace').decode('ascii')
                        print(f"[TRACE 8 - NO DEVICE TOKENS] Due moment '{title_safe}' for user '{moment_user_id}' ready but no active device tokens registered.", flush=True)

                    # Mark status DELIVERED ONLY IF push notification was successfully sent to at least one device
                    if moment_delivered_successfully:
                        update_moment_status(moment_id, 'DELIVERED')
                    else:
                        title_safe = moment['title'].encode('ascii', 'replace').decode('ascii')
                        print(f"[TRACE SCHEDULER STATUS] Due moment '{title_safe}' retained in ACTIVE state (delivery pending valid device registration/send success).", flush=True)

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
    print("[NotificationScheduler] Background notification scheduler loop started successfully.", flush=True)
    while scheduler_instance.is_running:
        try:
            scheduler_instance.evaluate_and_deliver_due_moments()
        except Exception as err:
            import traceback
            print(f"[NotificationScheduler ERROR] Exception caught in background loop: {err}", flush=True)
            traceback.print_exc()
        await asyncio.sleep(30)


def stop_scheduler_loop():
    scheduler_instance.is_running = False
    print("[NotificationScheduler] Background notification scheduler loop stopped.", flush=True)
