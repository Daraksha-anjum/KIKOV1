from services.personality import PersonalityService
from services.llm import LLMService
from services.validator import ResponseValidator
from services.pie import PIEService
from services.cal import CALService


class ConversationService:

    def __init__(self):
        self.personality = PersonalityService()
        self.llm = LLMService()
        self.validator = ResponseValidator()
        self.pie = PIEService()
        self.cal = CALService()

    def process_user_message(self, message: str, user_id: str = "default_user") -> str:
        """
        Flow:
        - For normal conversations: Original 5-step pipeline (Retrieval -> System Prompt -> LLM -> Validator -> Post-Extraction).
        - For explicit reminder requests ("remind me...", "set reminder..."): Pre-extracts time, injects confirmation into prompt.
        """
        msg_lower = message.lower().strip()
        
        # Strictly check if user is asking for a timed reminder
        is_reminder_request = any(kw in msg_lower for kw in ["remind", "ping me", "set reminder", "set a reminder"])
        print(f"[TRACE 2 - REMINDER INTENT CHECK] User: {user_id}, Message '{message}' -> is_reminder_request: {is_reminder_request}", flush=True)

        new_memory = None
        scheduled_info = None

        # Pre-process extraction ONLY for explicit reminder requests
        if is_reminder_request:
            try:
                print(f"[TRACE 2 - PRE-EXTRACTION TRIGGERED] Executing extract_and_store_memory for User: {user_id}, Message: '{message}'", flush=True)
                new_memory = self.pie.extract_and_store_memory(message, "", user_id=user_id)
                if new_memory and new_memory.get('event_date'):
                    self.cal.evaluate_companion_moments(user_id=user_id)
                    scheduled_info = {
                        "time": new_memory.get('event_time') or "the requested time",
                        "date": new_memory.get('event_date'),
                        "content": new_memory.get('content')
                    }
                    print(f"[TRACE 2 - SCHEDULED INFO READY] User: {user_id}, Scheduled Info: {scheduled_info}", flush=True)
            except Exception as e:
                print(f"[PIEService Warning] Reminder pre-extraction failed: {e}", flush=True)

        # Step 1: PIE Memory Retrieval
        recalled_context = self.pie.retrieve_relevant_memories(message, user_id=user_id)

        # Step 2: Personality Engine & System Prompt Assembly
        base_prompt = self.personality.get_system_prompt()
        prompt_sections = [base_prompt]

        if recalled_context:
            prompt_sections.append(recalled_context)

        # Inject real-time reminder confirmation ONLY when an explicit reminder request was processed
        if scheduled_info:
            reminder_ctx = (
                f"--- REAL-TIME BACKEND REMINDER ACTION CONFIRMED ---\n"
                f"STATUS: SUCCESS. A real push notification reminder HAS BEEN SCHEDULED in KIKO backend.\n"
                f"Scheduled Time: {scheduled_info['time']} (Date: {scheduled_info['date']})\n"
                f"Task/Content: {scheduled_info['content']}\n"
                f"INSTRUCTION FOR KIKO: Explicitly acknowledge to the user that you have scheduled this reminder for them at {scheduled_info['time']} and will push a notification to their device when it's time. DO NOT say you cannot set alarms, timers, or notifications."
            )
            prompt_sections.append(reminder_ctx)

        full_system_prompt = "\n\n".join(prompt_sections)

        # Step 3: Single LLM Generation (Gemini)
        raw_response = self.llm.generate_response(prompt=message, system_prompt=full_system_prompt)

        # Step 4: Response Validation
        validated_reply = self.validator.validate_and_format(raw_response, scheduled_info=scheduled_info)

        # Step 5: Post-generation PIE Memory Extraction for normal conversational messages
        if not is_reminder_request:
            try:
                self.pie.extract_and_store_memory(message, validated_reply, llm_client=self.llm.client, user_id=user_id)
            except Exception as e:
                print(f"[PIEService Warning] Memory extraction failed silently: {e}")

        return validated_reply


