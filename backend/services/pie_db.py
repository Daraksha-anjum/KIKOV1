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


def init_db():
    """Initializes SQLite database tables for PIE memories, timeline events, companion moments, and notification history."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL DEFAULT 'default_user',
                category TEXT NOT NULL,
                content TEXT NOT NULL,
                importance_level TEXT NOT NULL DEFAULT 'MEDIUM',
                importance_score INTEGER NOT NULL DEFAULT 5,
                confidence REAL NOT NULL DEFAULT 1.0,
                source TEXT NOT NULL DEFAULT 'conversation',
                state TEXT NOT NULL DEFAULT 'ACTIVE',
                event_date TEXT,
                event_time TEXT,
                times_recalled INTEGER DEFAULT 0,
                last_recalled TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
        """)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS companion_moments (
                id TEXT PRIMARY KEY,
                moment_key TEXT UNIQUE NOT NULL,
                type TEXT NOT NULL,
                priority TEXT NOT NULL DEFAULT 'medium',
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                action_prompt TEXT,
                scheduled_for TEXT,
                status TEXT NOT NULL DEFAULT 'ACTIVE',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
        """)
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
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS notification_history (
                id TEXT PRIMARY KEY,
                moment_id TEXT NOT NULL,
                device_token TEXT,
                sent_at TEXT DEFAULT CURRENT_TIMESTAMP,
                status TEXT NOT NULL DEFAULT 'DELIVERED',
                opened_at TEXT
            );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_memories_user_state ON memories(user_id, state);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_memories_event_date ON memories(event_date);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_moments_status ON companion_moments(status);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_history_moment ON notification_history(moment_id);")

        # Safe migrations for companion_moments and notification_history user_id column
        try:
            cursor.execute("ALTER TABLE companion_moments ADD COLUMN scheduled_for TEXT;")
        except sqlite3.OperationalError:
            pass

        try:
            cursor.execute("ALTER TABLE companion_moments ADD COLUMN user_id TEXT NOT NULL DEFAULT 'default_user';")
        except sqlite3.OperationalError:
            pass

        try:
            cursor.execute("ALTER TABLE notification_history ADD COLUMN user_id TEXT NOT NULL DEFAULT 'default_user';")
        except sqlite3.OperationalError:
            pass

        cursor.execute("CREATE INDEX IF NOT EXISTS idx_moments_user_status ON companion_moments(user_id, status);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_history_user ON notification_history(user_id);")

        conn.commit()


def save_memory(
    category: str,
    content: str,
    importance_level: str = "MEDIUM",
    importance_score: int = 5,
    confidence: float = 1.0,
    source: str = "conversation",
    state: str = "ACTIVE",
    event_date: Optional[str] = None,
    event_time: Optional[str] = None,
    user_id: str = "default_user"
) -> Dict[str, Any]:
    init_db()
    memory_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()

    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO memories (
                id, user_id, category, content, importance_level, importance_score,
                confidence, source, state, event_date, event_time, times_recalled,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
        """, (
            memory_id, user_id, category, content, importance_level, importance_score,
            confidence, source, state, event_date, event_time, now, now
        ))
        conn.commit()

    saved_row = get_memory_by_id(memory_id)
    print(f"[TRACE 4 - MEMORY STORED] Memory ID: {memory_id}, Category: {category}, Date: {event_date}, Time: {event_time}", flush=True)
    return saved_row


def get_memory_by_id(memory_id: str) -> Optional[Dict[str, Any]]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        row = cursor.execute("SELECT * FROM memories WHERE id = ?", (memory_id,)).fetchone()
        return dict(row) if row else None


def get_active_memories(user_id: str = "default_user") -> List[Dict[str, Any]]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        rows = cursor.execute(
            "SELECT * FROM memories WHERE user_id = ? AND state IN ('ACTIVE', 'RECURRING') ORDER BY importance_score DESC, created_at DESC",
            (user_id,)
        ).fetchall()
        return [dict(r) for r in rows]


def get_timeline_memories(user_id: str = "default_user") -> List[Dict[str, Any]]:
    init_db()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        rows = cursor.execute(
            "SELECT * FROM memories WHERE user_id = ? AND event_date IS NOT NULL AND state != 'EXPIRED' ORDER BY event_date ASC, event_time ASC",
            (user_id,)
        ).fetchall()
        return [dict(r) for r in rows]


def mark_memory_recalled(memory_id: str):
    now = datetime.utcnow().isoformat()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE memories SET times_recalled = times_recalled + 1, last_recalled = ?, updated_at = ? WHERE id = ?",
            (now, now, memory_id)
        )
        conn.commit()


# Companion Moments database functions
def save_or_update_moment(
    moment_key: str,
    moment_type: str,
    priority: str,
    title: str,
    message: str,
    action_prompt: Optional[str] = None,
    scheduled_for: Optional[str] = None,
    user_id: str = "default_user"
) -> Optional[Dict[str, Any]]:
    init_db()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        existing = cursor.execute(
            "SELECT * FROM companion_moments WHERE user_id = ? AND moment_key = ?",
            (user_id, moment_key)
        ).fetchone()

        if existing:
            if existing['status'] in ('DISMISSED', 'COMPLETED'):
                return None
            return dict(existing)

        moment_id = f"moment-{str(uuid.uuid4())[:8]}"
        now = datetime.utcnow().isoformat()
        cursor.execute("""
            INSERT INTO companion_moments (
                id, user_id, moment_key, type, priority, title, message, action_prompt, scheduled_for, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
        """, (moment_id, user_id, moment_key, moment_type, priority, title, message, action_prompt, scheduled_for, now, now))
        conn.commit()

        row = cursor.execute("SELECT * FROM companion_moments WHERE id = ?", (moment_id,)).fetchone()
        result = dict(row) if row else None
        title_safe = title.encode('ascii', 'replace').decode('ascii')
        print(f"[TRACE 5 - MOMENT STORED] User: {user_id}, Moment ID: {moment_id}, Key: {moment_key}, Title: '{title_safe}', Scheduled For: {scheduled_for}, Status: ACTIVE", flush=True)
        return result


def update_moment_status(moment_id: str, new_status: str):
    now = datetime.utcnow().isoformat()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE companion_moments SET status = ?, updated_at = ? WHERE id = ?",
            (new_status, now, moment_id)
        )
        conn.commit()


def get_active_companion_moments(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    init_db()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        if user_id:
            rows = cursor.execute(
                "SELECT * FROM companion_moments WHERE user_id = ? AND status IN ('ACTIVE', 'DELIVERED') ORDER BY created_at DESC",
                (user_id,)
            ).fetchall()
        else:
            rows = cursor.execute(
                "SELECT * FROM companion_moments WHERE status IN ('ACTIVE', 'DELIVERED') ORDER BY created_at DESC"
            ).fetchall()
        return [dict(r) for r in rows]


# Notification History Analytics & Tracking
def record_notification_delivery(
    moment_id: str,
    device_token: Optional[str] = None,
    status: str = "DELIVERED",
    user_id: str = "default_user"
):
    init_db()
    now = datetime.utcnow().isoformat()
    history_id = f"hist-{str(uuid.uuid4())[:8]}"
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO notification_history (id, user_id, moment_id, device_token, sent_at, status)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (history_id, user_id, moment_id, device_token, now, status))
        conn.commit()


def mark_notification_opened(moment_id: str):
    now = datetime.utcnow().isoformat()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE notification_history SET opened_at = ?, status = 'OPENED' WHERE moment_id = ?
        """, (now, moment_id))
        cursor.execute("""
            UPDATE companion_moments SET status = 'COMPLETED', updated_at = ? WHERE id = ?
        """, (now, moment_id))
        conn.commit()


def get_last_delivery_info(user_id: str = "default_user") -> Optional[Dict[str, Any]]:
    init_db()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        row = cursor.execute("SELECT * FROM notification_history WHERE user_id = ? ORDER BY sent_at DESC LIMIT 1", (user_id,)).fetchone()
        return dict(row) if row else None


def get_pending_moments_count(user_id: str = "default_user") -> int:
    init_db()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        count = cursor.execute("SELECT COUNT(*) FROM companion_moments WHERE user_id = ? AND status = 'ACTIVE'", (user_id,)).fetchone()[0]
        return count


init_db()
