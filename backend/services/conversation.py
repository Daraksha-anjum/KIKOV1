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

    def process_user_message(self, message: str) -> str:
        """
        Flow:
        1. PIE Memory Extraction & Scheduling: Intercept natural language datetime/reminders BEFORE LLM generation.
        2. PIE Memory Retrieval: Query active relevant memories.
        3. Personality Engine & Context Injection: Inject recalled memories, Constitution, AND scheduled reminder status into system prompt.
        4. LLM Generation: Call Gemini API with full awareness of backend scheduled action.
        5. Response Validator: Clean, validate & scrub AI boilerplate / refusal disclaimers.
        """
        # Step 1: Pre-process memory extraction and schedule reminder if present
        new_memory = None
        try:
            new_memory = self.pie.extract_and_store_memory(message, "", llm_client=self.llm.client)
            if new_memory and new_memory.get('event_date'):
                # Immediately evaluate CAL so companion_moments is created
                self.cal.evaluate_companion_moments()
        except Exception as e:
            print(f"[PIEService Warning] Pre-generation memory extraction failed silently: {e}")

        # Step 2: PIE Memory Retrieval
        recalled_context = self.pie.retrieve_relevant_memories(message)

        # Step 3: Personality Engine & System Prompt Assembly
        base_prompt = self.personality.get_system_prompt()
        prompt_sections = [base_prompt]

        if recalled_context:
            prompt_sections.append(recalled_context)

        # Inject real-time reminder confirmation if a reminder was just scheduled
        if new_memory and new_memory.get('event_date'):
            event_time = new_memory.get('event_time') or "scheduled time"
            event_date = new_memory.get('event_date')
            reminder_ctx = (
                f"--- REAL-TIME BACKEND REMINDER ACTION CONFIRMED ---\n"
                f"STATUS: SUCCESS. A real push notification reminder HAS BEEN SCHEDULED in KIKO backend.\n"
                f"Scheduled Time: {event_time} (Date: {event_date})\n"
                f"Task/Content: {new_memory.get('content')}\n"
                f"INSTRUCTION FOR KIKO: Explicitly acknowledge to the user that you have scheduled this reminder for them at {event_time} and will push a notification to their device when it's time. DO NOT say you cannot set alarms, timers, or notifications."
            )
            prompt_sections.append(reminder_ctx)

        full_system_prompt = "\n\n".join(prompt_sections)

        # Step 4: Single LLM Generation
        raw_response = self.llm.generate_response(prompt=message, system_prompt=full_system_prompt)

        # Step 5: Response Validation & Disclaimer Scrubbing
        scheduled_info = None
        if new_memory and new_memory.get('event_date'):
            scheduled_info = {
                "time": new_memory.get('event_time') or "the requested time",
                "date": new_memory.get('event_date'),
                "content": new_memory.get('content')
            }

        validated_reply = self.validator.validate_and_format(raw_response, scheduled_info=scheduled_info)

        return validated_reply

