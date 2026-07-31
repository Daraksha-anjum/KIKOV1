import asyncio
from datetime import datetime, timedelta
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
    prevents duplicate log spam, and cleans up legacy overdue moments.
    """

    def __init__(self):
        self.cal_service = CALService()
        self.device_service = DeviceService()
        self.firebase_admin = FirebaseAdminService()
        self.is_running = False
        self.last_check_time: Optional[str] = None
        self._logged_no_tokens: set = set()

    def evaluate_and_deliver_due_moments(self) -> Dict[str, Any]:
        """
        Evaluates active due Companion Moments and delivers push notifications to registered devices.
        """
        now_utc = datetime.utcnow()
        now_local = get_local_now().replace(tzinfo=None)
        now_iso = now_utc.isoformat()
        self.last_check_time = now_iso

        active_moments = self.cal_service.evaluate_companion_moments()

        print(f"[TRACE 6 - SCHEDULER HEARTBEAT] Local Time: {now_local.isoformat()} | UTC Time: {now_utc.isoformat()} | SQL: SELECT * FROM companion_moments WHERE status IN ('ACTIVE', 'DELIVERED') | Total Rows Returned: {len(active_moments)}", flush=True)

        delivered_count = 0
        delivery_results = []

        for moment in active_moments:
            status = moment.get('status')
            scheduled_for = moment.get('scheduled_for')
            moment_user_id = moment.get('user_id', 'default_user')
            moment_id = moment['id']

            if status == 'ACTIVE':
                is_due = True
                sched_dt = None

                if scheduled_for:
                    try:
                        sched_dt = datetime.fromisoformat(scheduled_for).replace(tzinfo=None)
                        if sched_dt > now_local:
                            is_due = False
                    except ValueError:
                        pass

                if is_due:
                    device_tokens = self.device_service.get_active_device_tokens(moment_user_id)

                    # Fix 3: Automatic Cleanup for Legacy default_user or Overdue Moments (> 1 hour overdue with 0 tokens)
                    if not device_tokens:
                        is_legacy_default = (moment_user_id == 'default_user')
                        is_significantly_overdue = (sched_dt is not None and (now_local - sched_dt) > timedelta(hours=1))

                        if is_legacy_default or is_significantly_overdue:
                            update_moment_status(moment_id, 'EXPIRED')
                            print(f"[SCHEDULER CLEANUP] Overdue moment '{moment_id}' (User: {moment_user_id}, Scheduled: {scheduled_for}) marked EXPIRED (0 device tokens available).", flush=True)
                            continue

                        # Fix 4: Suppress repeated NO DEVICE TOKENS log spam (log once per moment ID)
                        if moment_id not in self._logged_no_tokens:
                            title_safe = moment['title'].encode('ascii', 'replace').decode('ascii')
                            print(f"[TRACE 8 - NO DEVICE TOKENS] Due moment '{title_safe}' (ID: {moment_id}) for user '{moment_user_id}' ready but 0 active device tokens registered.", flush=True)
                            self._logged_no_tokens.add(moment_id)
                        continue

                    # If device tokens ARE found, clear from warned cache and proceed to deliver
                    if moment_id in self._logged_no_tokens:
                        self._logged_no_tokens.remove(moment_id)

                    title, body = format_companion_notification(moment)
                    action_prompt = moment.get('action_prompt', '')

                    title_safe = title.encode('ascii', 'replace').decode('ascii')
                    body_safe = body.encode('ascii', 'replace').decode('ascii')
                    print(f"[TRACE 7 - DUE MOMENT SELECTED] Moment ID: {moment_id}, User: {moment_user_id}, Title: '{title_safe}', Body: '{body_safe}', Scheduled For: {scheduled_for}, Status: {status}", flush=True)

                    payload_data = {
                        "moment_id": moment_id,
                        "action_prompt": action_prompt,
                        "type": moment.get('type', 'check_in'),
                        "deep_link": f"/chat?moment={moment_id}"
                    }

                    moment_delivered_successfully = False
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
