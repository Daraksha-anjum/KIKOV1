from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from services.pie_db import get_timeline_memories, get_active_memories, save_or_update_moment, get_active_companion_moments
from services.pie import get_local_now


class CALService:
    """
    Companion Awareness Layer (CAL) - Proactive Judgment Engine.
    Evaluates PIE memories and timeline events without modifying them,
    producing UI-agnostic Companion Moments for the KIKO Companion Feed.
    """

    def evaluate_companion_moments(self, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Evaluates timeline events and emotional open loops to generate Companion Moments.
        """
        target_user = user_id or "default_user"
        today = get_local_now().date()
        today_str = today.isoformat()
        tomorrow_str = (today + timedelta(days=1)).isoformat()

        # 1. Evaluate Timeline Events (Today & Tomorrow)
        timeline_memories = get_timeline_memories(user_id=target_user)
        for ev in timeline_memories:
            ev_date = ev.get('event_date')
            ev_time = ev.get('event_time')
            content = ev.get('content', '')
            category = ev.get('category', '')
            content_lower = content.lower()

            scheduled_for = None
            if ev_date:
                if ev_time:
                    scheduled_for = f"{ev_date}T{ev_time}:00"
                else:
                    scheduled_for = f"{ev_date}T09:00:00"

            # Interview / Exam Today
            if ev_date == today_str and ("interview" in content_lower or "exam" in content_lower or "test" in content_lower):
                key = f"moment-interview-today-{target_user}-{ev['id']}"
                save_or_update_moment(
                    moment_key=key,
                    moment_type="interview_reminder",
                    priority="high",
                    title="Milestone Today",
                    message="Today is the day! Wishing you immense focus and calm for your interview.",
                    action_prompt="Hey KIKO, give me a quick pep talk before my interview today.",
                    scheduled_for=scheduled_for,
                    user_id=target_user
                )

            # Interview / Exam Tomorrow
            elif ev_date == tomorrow_str and ("interview" in content_lower or "exam" in content_lower or "test" in content_lower):
                key = f"moment-interview-tomorrow-{target_user}-{ev['id']}"
                save_or_update_moment(
                    moment_key=key,
                    moment_type="interview_reminder",
                    priority="high",
                    title="Upcoming Milestone Tomorrow",
                    message="Good luck for tomorrow's interview. Remember to rest well and stay confident.",
                    action_prompt="Hey KIKO, help me do a quick review before my interview tomorrow.",
                    scheduled_for=scheduled_for,
                    user_id=target_user
                )

            # Birthday / Anniversary Tomorrow
            elif ev_date == tomorrow_str and ("birthday" in content_lower or "anniversary" in content_lower):
                key = f"moment-bday-{target_user}-{ev['id']}"
                save_or_update_moment(
                    moment_key=key,
                    moment_type="reminder",
                    priority="medium",
                    title="Special Day Tomorrow",
                    message=f"Don't forget to send warm wishes tomorrow for: {content}.",
                    action_prompt=f"Remind me to reach out for {content} tomorrow.",
                    scheduled_for=scheduled_for,
                    user_id=target_user
                )

            # Generic Reminder / Task with valid event_date
            else:
                key = f"moment-reminder-{target_user}-{ev['id']}"
                save_or_update_moment(
                    moment_key=key,
                    moment_type="reminder",
                    priority="high",
                    title="⏰ KIKO Reminder",
                    message=content,
                    action_prompt="Got it, KIKO!",
                    scheduled_for=scheduled_for,
                    user_id=target_user
                )

        # 2. Evaluate Emotional Open Loops from PIE Memories
        active_memories = get_active_memories(user_id=target_user)
        for mem in active_memories:
            content = mem.get('content', '')
            content_lower = content.lower()

            # Relational disagreement or fight
            if "fight" in content_lower or "disagreement" in content_lower or "argument" in content_lower or "riya" in content_lower:
                key = f"moment-relational-{target_user}-{mem['id']}"
                save_or_update_moment(
                    moment_key=key,
                    moment_type="emotional_check_in",
                    priority="medium",
                    title="Thoughtful Check-In",
                    message="It's been a little while since your disagreement. Did things get any better with Riya?",
                    action_prompt="Hey KIKO, I want to reflect on how things are going with Riya.",
                    user_id=target_user
                )

            # Recent setback or failure
            elif "failed" in content_lower or "setback" in content_lower:
                key = f"moment-setback-{target_user}-{mem['id']}"
                save_or_update_moment(
                    moment_key=key,
                    moment_type="reflection",
                    priority="medium",
                    title="Reflective Support",
                    message="Remember that one bump in the road doesn't define your path. How are you feeling about things today?",
                    action_prompt="Hey KIKO, let's talk about my next steps.",
                    user_id=target_user
                )

        # 3. Morning Encouragement (Daily Default)
        morning_key = f"moment-morning-{target_user}-{today_str}"
        save_or_update_moment(
            moment_key=morning_key,
            moment_type="morning_encouragement",
            priority="low",
            title="Morning Companion Reflection",
            message="Good day, Daraksha! I'm right here with you. Take a breath and let's approach today with clarity.",
            action_prompt="Hey KIKO, let's structure a calm and productive day.",
            user_id=target_user
        )

        return get_active_companion_moments(user_id=user_id)
