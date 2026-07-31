import os
import random
from pathlib import Path
from dotenv import load_dotenv

# Explicitly load .env from backend directory
env_path = Path(__file__).parent.parent / ".env"
load_dotenv(dotenv_path=env_path)


class LLMService:

    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        self.client = None
        self.sdk_type = None
        self._init_client()

    def _init_client(self):
        if not self.api_key or self.api_key == "your_gemini_api_key_here":
            print("[LLMService TRACE] GEMINI_API_KEY is missing or invalid in environment.", flush=True)
            self.client = None
            return

        try:
            from google import genai
            self.client = genai.Client(api_key=self.api_key)
            self.sdk_type = "genai"
            print(f"[LLMService TRACE] Gemini Client initialized with new google-genai SDK. Key length: {len(self.api_key)}", flush=True)
        except ImportError:
            try:
                import google.generativeai as genai_legacy
                genai_legacy.configure(api_key=self.api_key)
                self.client = genai_legacy.GenerativeModel("gemini-pro")
                self.sdk_type = "generativeai"
                print(f"[LLMService TRACE] Gemini Client initialized with legacy google.generativeai SDK.", flush=True)
            except Exception as e:
                print(f"[LLMService ERROR] Failed to initialize Gemini SDK: {type(e).__name__}: {e}", flush=True)
                self.client = None

    def generate_response(self, prompt: str, system_prompt: str) -> str:
        """
        Generates response using Gemini API.
        Uses valid, supported Gemini models for the google-genai SDK.
        Enforces Contextual Companion Safe Mode if API key is missing or request fails.
        """
        if not self.client:
            self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
            self._init_client()
            if not self.client:
                print("[TRACE CHAT LLM] Client is unconfigured. Returning Contextual Safe Mode response.", flush=True)
                return self._get_contextual_safe_response(prompt, is_quota_error=False)

        full_prompt = f"{system_prompt}\n\nUser Message: {prompt}\n\nKIKO Companion Response:"
        print(f"[TRACE CHAT LLM REQ] Full prompt assembled ({len(full_prompt)} chars). Initiating Gemini API call...", flush=True)

        last_exception = None
        quota_exhausted = False

        if getattr(self, "sdk_type", "") == "genai":
            # Valid, officially supported models in google-genai SDK
            candidate_models = [
                "gemini-2.5-flash",
                "gemini-2.0-flash",
                "gemini-2.5-pro",
                "gemini-flash-latest"
            ]

            for model_name in candidate_models:
                try:
                    print(f"[TRACE CHAT LLM CALL] Attempting Gemini model '{model_name}'...", flush=True)
                    response = self.client.models.generate_content(
                        model=model_name,
                        contents=full_prompt,
                    )
                    if response and hasattr(response, "text") and response.text:
                        reply_text = response.text.strip()
                        print(f"[TRACE CHAT LLM SUCCESS] Model '{model_name}' returned successful response ({len(reply_text)} chars).", flush=True)
                        return reply_text
                    else:
                        print(f"[TRACE CHAT LLM WARNING] Model '{model_name}' returned empty response object.", flush=True)
                except Exception as err:
                    last_exception = err
                    err_str = str(err).lower()
                    if "429" in err_str or "resource_exhausted" in err_str or "quota" in err_str:
                        quota_exhausted = True
                        print(f"[LLM QUOTA EXHAUSTED] Model '{model_name}' failed due to 429 Quota Exhaustion: {err}", flush=True)
                    elif "404" in err_str or "not_found" in err_str:
                        print(f"[LLM MODEL NOT FOUND] Model '{model_name}' is not available for current API version (404 NOT_FOUND).", flush=True)
                    else:
                        print(f"[TRACE CHAT LLM MODEL EXCEPTION] Model '{model_name}' failed: {type(err).__name__}: {err}", flush=True)
                    continue

        elif getattr(self, "sdk_type", "") == "generativeai":
            try:
                print("[TRACE CHAT LLM CALL] Attempting legacy GenerativeModel generate_content...", flush=True)
                response = self.client.generate_content(full_prompt)
                if response and hasattr(response, "text") and response.text:
                    reply_text = response.text.strip()
                    print(f"[TRACE CHAT LLM SUCCESS] Legacy Gemini returned successful response ({len(reply_text)} chars).", flush=True)
                    return reply_text
            except Exception as err:
                last_exception = err
                err_str = str(err).lower()
                if "429" in err_str or "resource_exhausted" in err_str or "quota" in err_str:
                    quota_exhausted = True
                    print(f"[LLM QUOTA EXHAUSTED] Legacy Gemini failed due to 429 Quota Exhaustion: {err}", flush=True)
                else:
                    print(f"[TRACE CHAT LLM EXCEPTION] Legacy Gemini call failed: {type(err).__name__}: {err}", flush=True)

        if quota_exhausted:
            print(f"[LLM QUOTA EXHAUSTED] All Gemini model attempts failed due to 429 Quota Limits. Triggering Contextual Safe Mode for prompt: '{prompt[:40]}...'", flush=True)
        else:
            print(f"[TRACE CHAT LLM FALLBACK TRIGGERED] All Gemini model attempts failed. Last Exception: {last_exception}. Triggering Contextual Safe Mode.", flush=True)

        return self._get_contextual_safe_response(prompt, is_quota_error=quota_exhausted)

    def _get_contextual_safe_response(self, prompt: str, is_quota_error: bool = False) -> str:
        """
        Generates a warm, caring, contextual fallback response matched to the user's message intent.
        """
        p_lower = prompt.lower().strip()

        # 1. Reminder / Task Request
        if any(kw in p_lower for kw in ["remind", "reminder", "schedule", "timer", "alarm", "task"]):
            return "💧 I've remembered that for you! My AI thinking service is taking a brief pause right now, but your reminder is safe."

        # 2. Sadness / Emotional distress / Failure
        if any(kw in p_lower for kw in ["sad", "fail", "failed", "upset", "cry", "depressed", "hurt", "lonely", "stress", "anxious"]):
            return "💜 I'm sorry you're going through that. I'm right here by your side even though I'm taking a quiet moment right now."

        # 3. Humor / Joke / Entertainment
        if any(kw in p_lower for kw in ["joke", "funny", "laugh", "bored", "game", "riddle"]):
            return "😅 My AI brain seems to be taking a short break right now. Ask me again in a little while!"

        # 4. Greeting
        if any(kw in p_lower for kw in ["hi", "hello", "hey", "good morning", "good evening", "kiko"]):
            return "✨ Hey there! I'm right here with you. I'm taking a brief breath to refresh my thinking, but I'm listening. How are you feeling today?"

        # 5. Default Contextual Fallback
        return "💜 I hear you! I'm taking a quiet moment to refresh right now, but I'm right by your side. Tell me a bit more, and we can explore it together."
