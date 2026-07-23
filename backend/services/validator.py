import re


class ResponseValidator:

    def __init__(self):
        # Robotic AI disclaimers and boilerplate patterns to remove
        self.disclaimer_patterns = [
            re.compile(r"as an ai (language model|assistant|companion)?[\s,]*", re.IGNORECASE),
            re.compile(r"i am an ai (language model|assistant|companion)?[\s,]*", re.IGNORECASE),
            re.compile(r"how can i assist (you|your day) today\??", re.IGNORECASE),
            re.compile(r"i'm keeping track of this for you\.?", re.IGNORECASE),
            re.compile(r"feel free to ask me anything else[\.\!]?", re.IGNORECASE),
        ]

    def validate_and_format(self, raw_reply: str) -> str:
        """
        Validates, cleans, and strips robotic boilerplate from the LLM response.
        """
        if not raw_reply:
            return "I'm right here with you."

        cleaned = raw_reply.strip()

        # Remove surrounding quotes if the LLM output is wrapped in quotes
        if cleaned.startswith('"') and cleaned.endswith('"') and len(cleaned) > 2:
            cleaned = cleaned[1:-1].strip()

        # Scrub robotic disclaimer patterns
        for pattern in self.disclaimer_patterns:
            cleaned = pattern.sub("", cleaned).strip()

        # Capitalize first letter if scrubbing altered start
        if cleaned and cleaned[0].islower():
            cleaned = cleaned[0].upper() + cleaned[1:]

        return cleaned or "I'm right here with you."
