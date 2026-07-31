import os
import json
from pathlib import Path
from typing import Dict, Any, Optional

try:
    import firebase_admin
    from firebase_admin import credentials, messaging
    FIREBASE_ADMIN_INSTALLED = True
except ImportError:
    FIREBASE_ADMIN_INSTALLED = False


class FirebaseAdminService:
    _instance = None
    _initialized_with_credentials = False

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(FirebaseAdminService, cls).__new__(cls)
            cls._instance._init_sdk()
        return cls._instance

    def _init_sdk(self):
        if not FIREBASE_ADMIN_INSTALLED:
            print("[FirebaseAdminService] firebase_admin package is not installed.")
            return

        # Check for Firebase Service Account JSON credential files
        backend_dir = Path(__file__).parent.parent
        possible_paths = [
            backend_dir / "serviceAccountKey.json",
            backend_dir / "firebase_service_account.json",
            Path(os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "")),
            Path(os.getenv("GOOGLE_APPLICATION_CREDENTIALS", ""))
        ]

        cert_path = None
        for p in possible_paths:
            if str(p) and p.exists() and p.is_file():
                cert_path = str(p)
                break

        if cert_path:
            try:
                cred = credentials.Certificate(cert_path)
                if firebase_admin._apps:
                    firebase_admin.delete_app(firebase_admin.get_app())
                firebase_admin.initialize_app(cred)
                self._initialized_with_credentials = True
                print(f"[FirebaseAdminService SUCCESS] Initialized Firebase Admin SDK with Service Account Key: {cert_path}")
                return
            except Exception as err:
                print(f"[FirebaseAdminService Error] Service account key error: {err}")

        # Check for JSON string in environment variable
        json_env = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON")
        if json_env:
            try:
                service_dict = json.loads(json_env)
                cred = credentials.Certificate(service_dict)
                if firebase_admin._apps:
                    firebase_admin.delete_app(firebase_admin.get_app())
                firebase_admin.initialize_app(cred)
                self._initialized_with_credentials = True
                print("[FirebaseAdminService SUCCESS] Initialized using FIREBASE_SERVICE_ACCOUNT_JSON env var.")
                return
            except Exception as err:
                print(f"[FirebaseAdminService Error] JSON env var error: {err}")

        # Default initialization fallback
        if not firebase_admin._apps:
            try:
                firebase_admin.initialize_app(options={'projectId': 'kikov1'})
                print("[FirebaseAdminService] Initialized default project app. (Awaiting serviceAccountKey.json for FCM OAuth signing).")
            except Exception as err:
                print(f"[FirebaseAdminService Error] Default init error: {err}")

    @property
    def is_connected(self) -> bool:
        return bool(firebase_admin._apps)

    @property
    def has_credentials(self) -> bool:
        # Check if serviceAccountKey.json was placed in backend/
        if not self._initialized_with_credentials:
            self._init_sdk()
        return self._initialized_with_credentials

    def send_fcm_notification(
        self,
        device_token: str,
        title: str,
        body: str,
        data: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """
        Delivers real FCM push notification using Firebase Admin SDK.
        Returns actual Firebase response Message ID or exact FCM error message.
        """
        if not FIREBASE_ADMIN_INSTALLED:
            print("[FirebaseAdminService Error] Cannot send FCM notification: firebase_admin package is not installed.", flush=True)
            return {"success": False, "error": "firebase_admin package is not installed"}

        # Ensure latest credential check
        if not self._initialized_with_credentials:
            self._init_sdk()

        data_payload = dict(data) if data else {}
        data_payload["title"] = str(title)
        data_payload["body"] = str(body)

        title_log = title.encode('ascii', 'replace').decode('ascii')
        body_log = body.encode('ascii', 'replace').decode('ascii')
        print(f"[STAGE 1 - FCM BACKEND PAYLOAD] Token: {device_token[:15]}... | Title: '{title_log}' | Body: '{body_log}' | Data Keys: {list(data_payload.keys())}", flush=True)

        try:
            msg = messaging.Message(
                notification=messaging.Notification(title=title, body=body),
                data=data_payload,
                token=device_token,
            )
            response = messaging.send(msg)
            print(f"[STAGE 3 - FCM SEND SUCCESS] Message ID: {response}", flush=True)
            return {"success": True, "message_id": response}
        except Exception as err:
            error_msg = str(err)
            print(f"[FirebaseAdminService FCM Push Error]: {error_msg}")
            return {"success": False, "error": error_msg}
