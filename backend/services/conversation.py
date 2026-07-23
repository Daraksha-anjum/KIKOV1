from services.personality import PersonalityService
from services.llm import LLMService
from services.validator import ResponseValidator
from services.pie import PIEService


class ConversationService:

    def __init__(self):
        self.personality = PersonalityService()
        self.llm = LLMService()
        self.validator = ResponseValidator()
        self.pie = PIEService()

    def process_user_message(self, message: str) -> str:
        """
        Flow:
        1. PIE Memory Retrieval: Query active relevant memories.
        2. Personality Engine: Inject recalled memories & KIKO Constitution into system prompt.
        3. LLM Generation: Call Gemini API (single API call).
        4. Response Validator: Clean, validate & scrub AI boilerplate.
        5. PIE Memory Extraction: Extract & persist new memory candidate if detected.
        """
        # Step 1: PIE Memory Retrieval
        recalled_context = self.pie.retrieve_relevant_memories(message)

        # Step 2: Personality Engine & System Prompt Assembly
        base_prompt = self.personality.get_system_prompt()
        if recalled_context:
            full_system_prompt = f"{base_prompt}\n\n{recalled_context}"
        else:
            full_system_prompt = base_prompt

        # Step 3: Single LLM Generation
        raw_response = self.llm.generate_response(prompt=message, system_prompt=full_system_prompt)

        # Step 4: Response Validation
        validated_reply = self.validator.validate_and_format(raw_response)

        # Step 5: PIE Extraction & Storage (Zero additional LLM calls)
        try:
            self.pie.extract_and_store_memory(message, validated_reply, llm_client=self.llm.client)
        except Exception as e:
            print(f"[PIEService Warning] Memory extraction failed silently: {e}")

        return validated_reply
