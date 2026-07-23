import os
import random
from pathlib import Path
from dotenv import load_dotenv

# Explicitly load .env from backend directory
env_path = Path(__file__).parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

# Companion Safe Mode responses when LLM is unconfigured or unreachable
COMPANION_SAFE_RESPONSES = [
    "I'm right here with you. I'm taking a quiet moment to reflect, but I'm listening. Tell me more about what's on your mind.",
    "I hear you. Let's take a pause together and break this down step by step.",
    "I'll hold onto this thought with you. How are you feeling right now as we look at this?",
    "I'm right by your side. Tell me a bit more, and we can explore it together.",
]


class LLMService:

    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        self.client = None
        self._init_client()

    def _init_client(self):
        if not self.api_key or self.api_key == "your_gemini_api_key_here":
            self.client = None
            return

        try:
            from google import genai
            self.client = genai.Client(api_key=self.api_key)
            self.sdk_type = "genai"
        except ImportError:
            try:
                import google.generativeai as genai_legacy
                genai_legacy.configure(api_key=self.api_key)
                self.client = genai_legacy.GenerativeModel("gemini-1.5-flash")
                self.sdk_type = "generativeai"
            except Exception as e:
                print(f"[LLMService Error] Failed to initialize Gemini SDK: {e}")
                self.client = None

    def generate_response(self, prompt: str, system_prompt: str) -> str:
        """
        Generates response using Gemini API.
        Enforces Companion Safe Mode if API key is missing or request fails.
        """
        if not self.client:
            # Re-attempt client init in case env key was set after startup
            self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
            self._init_client()
            if not self.client:
                return self._get_safe_mode_response()

        try:
            full_prompt = f"{system_prompt}\n\nUser Message: {prompt}\n\nKIKO Companion Response:"

            if getattr(self, "sdk_type", "") == "genai":
                # Try gemini-2.5-flash, fallback to gemini-2.0-flash / gemini-1.5-flash
                for model_name in ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]:
                    try:
                        response = self.client.models.generate_content(
                            model=model_name,
                            contents=full_prompt,
                        )
                        if response and hasattr(response, "text") and response.text:
                            return response.text.strip()
                    except Exception as err:
                        print(f"[LLMService] Model {model_name} attempt failed, trying next... ({err})")
                        continue

            elif getattr(self, "sdk_type", "") == "generativeai":
                response = self.client.generate_content(full_prompt)
                if response and hasattr(response, "text") and response.text:
                    return response.text.strip()
        except Exception as e:
            print(f"[LLMService Warning] Gemini API call failed: {e}")

        # Fallback to Companion Safe Mode
        return self._get_safe_mode_response()

    def _get_safe_mode_response(self) -> str:
        return random.choice(COMPANION_SAFE_RESPONSES)
