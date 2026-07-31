import json
import os
import re
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from services.pie_db import save_memory, get_active_memories, get_timeline_memories, mark_memory_recalled

try:
    from zoneinfo import ZoneInfo
except ImportError:
    from backports.zoneinfo import ZoneInfo


def get_local_now() -> datetime:
    """Returns datetime aware of user local timezone (default Asia/Kolkata)."""
    user_tz = os.getenv("USER_TIMEZONE", os.getenv("APP_TIMEZONE", "Asia/Kolkata"))
    try:
        return datetime.now(ZoneInfo(user_tz))
    except Exception:
        return datetime.now()


class PIEService:

    def retrieve_relevant_memories(self, user_message: str, user_id: str = "default_user") -> str:
        """
        Retrieves top relevant active memories for the user's current message,
        increments recall metrics, and formats context for system prompt injection.
        """
        active_memories = get_active_memories(user_id=user_id)
        if not active_memories:
            return ""

        msg_lower = user_message.lower()
        scored_memories = []

        for mem in active_memories:
            score = mem['importance_score']
            content_lower = mem['content'].lower()

            # Boost score if keywords match
            words = [w for w in msg_lower.split() if len(w) > 3]
            for word in words:
                if word in content_lower:
                    score += 4

            scored_memories.append((score, mem))

        # Sort by relevance score
        scored_memories.sort(key=lambda x: x[0], reverse=True)
        top_memories = [m for _, m in scored_memories[:3]]

        if not top_memories:
            return ""

        # Format for prompt injection and update recall counters
        lines = []
        for mem in top_memories:
            mark_memory_recalled(mem['id'])
            lines.append(f"- [{mem['category']}] {mem['content']} (Importance: {mem['importance_level']})")

        return "--- RECALLED PERSONAL CONTEXT ---\n" + "\n".join(lines)

    def extract_and_store_memory(
        self,
        user_message: str,
        kiko_reply: str,
        llm_client=None,
        user_id: str = "default_user"
    ) -> Optional[Dict[str, Any]]:
        """
        Analyzes conversation for memorable personal facts, preferences, goals, or life events.
        """
        msg_lower = user_message.lower()

        # Heuristic / Keyword-based candidate extraction
        event_date = None
        event_time = None
        category = None
        importance_level = "MEDIUM"
        importance_score = 5

        # Extract natural language datetime if present
        parsed_dt = self._parse_natural_datetime(msg_lower)
        if parsed_dt:
            event_date = parsed_dt.date().isoformat()
            event_time = parsed_dt.time().strftime("%H:%M")

        # Heuristic detection for common patterns
        if "interview" in msg_lower or "job" in msg_lower or "placed" in msg_lower or "exam" in msg_lower or "test" in msg_lower:
            category = "Life Event" if "placed" in msg_lower or "hired" in msg_lower else "Event"
            importance_level = "HIGH"
            importance_score = 8
            if not event_date:
                event_date = (get_local_now() + timedelta(days=1)).date().isoformat()

        elif "birthday" in msg_lower or "anniversary" in msg_lower:
            category = "Relationship"
            importance_level = "HIGH"
            importance_score = 8

        elif "remind" in msg_lower or "ping" in msg_lower or "need to" in msg_lower or "doctor" in msg_lower:
            category = "Task" if "remind" in msg_lower else "Event"
            importance_level = "HIGH" if "doctor" in msg_lower else "MEDIUM"
            importance_score = 7

        elif "prefer" in msg_lower or "like" in msg_lower or "love" in msg_lower or "hate" in msg_lower or "favorite" in msg_lower:
            category = "Preference"
            importance_level = "MEDIUM"
            importance_score = 5

        if category or parsed_dt:
            category = category or "Reminder"
            print(f"[TRACE 3 - REMINDER EXTRACTED] User: {user_id}, Category: {category}, Date: {event_date}, Time: {event_time}, Content: '{user_message.strip()}'", flush=True)
            saved = save_memory(
                category=category,
                content=user_message.strip(),
                importance_level=importance_level,
                importance_score=importance_score,
                confidence=0.95,
                source="conversation",
                state="ACTIVE",
                event_date=event_date,
                event_time=event_time,
                user_id=user_id
            )
            return saved

        return None

    def _parse_natural_datetime(self, text: str) -> Optional[datetime]:
        """
        Parses natural language datetime expressions into a normalized datetime object.
        Supports: "in X minutes", "in X hours", "tomorrow", "tomorrow 8 AM", "today 6 PM", "after lunch", "this evening".
        """
        now = get_local_now()

        # 1. "in X minutes" / "in X min"
        min_match = re.search(r'in\s+(\d+)\s*(?:minutes?|mins?)', text)
        if min_match:
            mins = int(min_match.group(1))
            return now + timedelta(minutes=mins)

        # 2. "in X hours" / "in X hrs"
        hr_match = re.search(r'in\s+(\d+)\s*(?:hours?|hrs?)', text)
        if hr_match:
            hrs = int(hr_match.group(1))
            return now + timedelta(hours=hrs)

        # 3. "tomorrow 8 AM" / "tomorrow at 8:30"
        if "tomorrow" in text:
            target_date = now.date() + timedelta(days=1)
            time_match = re.search(r'(\d{1,2})(?::(\d{2}))?\s*(am|pm)?', text)
            if time_match and ("am" in text or "pm" in text):
                hr = int(time_match.group(1))
                mn = int(time_match.group(2)) if time_match.group(2) else 0
                if "pm" in text and hr < 12:
                    hr += 12
                elif "am" in text and hr == 12:
                    hr = 0
                return datetime.combine(target_date, datetime.min.time().replace(hour=hr, minute=mn))
            return datetime.combine(target_date, datetime.min.time().replace(hour=9))

        # 4. "today 6 PM" / "this evening" / "after lunch"
        if "today" in text or "this evening" in text or "after lunch" in text:
            target_date = now.date()
            if "after lunch" in text:
                return datetime.combine(target_date, datetime.min.time().replace(hour=14, minute=0))
            if "this evening" in text:
                return datetime.combine(target_date, datetime.min.time().replace(hour=18, minute=0))
            return datetime.combine(target_date, datetime.min.time().replace(hour=18))

        return None

    def get_grouped_timeline(self, user_id: str = "default_user") -> Dict[str, List[Dict[str, Any]]]:
        raw_events = get_timeline_memories(user_id=user_id)
        today = get_local_now().date()
        tomorrow = today + timedelta(days=1)
        end_of_week = today + timedelta(days=7)

        grouped: Dict[str, List[Dict[str, Any]]] = {
            "Today": [],
            "Tomorrow": [],
            "This Week": [],
            "Upcoming": [],
        }

        for ev in raw_events:
            date_str = ev.get('event_date')
            if not date_str:
                continue

            try:
                ev_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            except ValueError:
                continue

            item = {
                "id": ev['id'],
                "title": ev['content'],
                "date": date_str,
                "time": ev.get('event_time') or "All Day",
                "category": ev['category'],
                "importance": ev['importance_level'],
                "source": ev['source'],
            }

            if ev_date == today:
                grouped["Today"].append(item)
            elif ev_date == tomorrow:
                grouped["Tomorrow"].append(item)
            elif today < ev_date <= end_of_week:
                grouped["This Week"].append(item)
            elif ev_date > end_of_week:
                grouped["Upcoming"].append(item)

        return grouped
