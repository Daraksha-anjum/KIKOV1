import sqlite3
import uuid
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any, Optional

DB_PATH = Path(__file__).parent.parent / "kiko.db"


def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


class DeviceService:

    def __init__(self):
        self.init_db()

    def init_db(self):
        """Initializes user_devices table."""
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS user_devices (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL DEFAULT 'default_user',
                    device_token TEXT UNIQUE NOT NULL,
                    platform TEXT DEFAULT 'web',
                    app_version TEXT DEFAULT '1.0.0',
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
                );
            """)
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_devices_token ON user_devices(device_token);")
            conn.commit()

    def register_device(
        self,
        device_token: str,
        platform: str = "web",
        app_version: str = "1.0.0",
        user_id: str = "default_user"
    ) -> Dict[str, Any]:
        """Registers or updates a user device token and removes any placeholder test tokens."""
        self.init_db()
        now = datetime.utcnow().isoformat()

        with get_db_connection() as conn:
            cursor = conn.cursor()

            # Clean up old placeholder test tokens if real token is being registered
            if device_token != "dev_token_android_test_99":
                cursor.execute("DELETE FROM user_devices WHERE device_token = 'dev_token_android_test_99'")

            existing = cursor.execute("SELECT * FROM user_devices WHERE device_token = ?", (device_token,)).fetchone()

            if existing:
                prev_user = existing['user_id']
                cursor.execute(
                    "UPDATE user_devices SET user_id = ?, platform = ?, app_version = ?, updated_at = ? WHERE device_token = ?",
                    (user_id, platform, app_version, now, device_token)
                )
                conn.commit()
                print(f"[DeviceService IDEMPOTENT UPDATE] Device token '{device_token[:15]}...' updated/re-bound from user '{prev_user}' to User ID: '{user_id}'.", flush=True)
                return dict(cursor.execute("SELECT * FROM user_devices WHERE device_token = ?", (device_token,)).fetchone())

            device_id = f"dev-{str(uuid.uuid4())[:8]}"
            cursor.execute("""
                INSERT INTO user_devices (id, user_id, device_token, platform, app_version, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (device_id, user_id, device_token, platform, app_version, now, now))
            conn.commit()
            print(f"[DeviceService IDEMPOTENT INSERT] Registered new device token '{device_token[:15]}...' for User ID: '{user_id}'.", flush=True)

            row = cursor.execute("SELECT * FROM user_devices WHERE id = ?", (device_id,)).fetchone()
            return dict(row)

    def get_active_device_tokens(self, user_id: str = "default_user") -> List[str]:
        self.init_db()
        with get_db_connection() as conn:
            cursor = conn.cursor()
            rows = cursor.execute("SELECT device_token FROM user_devices WHERE user_id = ?", (user_id,)).fetchall()
            return [r['device_token'] for r in rows]

    def remove_invalid_token(self, device_token: str):
        self.init_db()
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM user_devices WHERE device_token = ?", (device_token,))
            conn.commit()
            print(f"[DeviceService] Pruned invalid device token: {device_token[:15]}...")
