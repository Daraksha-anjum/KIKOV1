import os
from pathlib import Path


class PersonalityService:

    def __init__(self):
        self.prompts_dir = Path(__file__).parent.parent / "prompts"
        self.constitution = self._load_prompt("kiko_constitution.md")
        self.examples = self._load_prompt("conversation_examples.md")
        self.system_prompt = self._load_prompt("system.txt")

    def _load_prompt(self, filename: str) -> str:
        prompt_path = self.prompts_dir / filename
        if prompt_path.exists():
            with open(prompt_path, "r", encoding="utf-8") as f:
                return f.read().strip()
        return ""

    def get_system_prompt(self) -> str:
        """
        Combines The KIKO Constitution, Behavioral Exemplars, and Operational System Prompt.
        """
        sections = []

        if self.constitution:
            sections.append(f"--- KIKO CONSTITUTION ---\n{self.constitution}")

        if self.examples:
            sections.append(f"--- BEHAVIORAL EXEMPLARS & FEW-SHOT EXAMPLES ---\n{self.examples}")

        if self.system_prompt:
            sections.append(f"--- OPERATIONAL SYSTEM PROMPT ---\n{self.system_prompt}")

        return "\n\n".join(sections)
