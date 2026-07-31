import re
from typing import Tuple, Dict, Any

FIXED_TITLE = "💜 KIKO Reminder"

# EMOJI KEYWORD MATCHING DICTIONARY
EMOJI_MAP = [
    (r"\b(plant|plants|garden|flower|houseplants)\b", "🌱"),
    (r"\b(water|drink|hydrate|hydration|glass of water)\b", "💧"),
    (r"\b(call|phone|ring|contact|mom|mother|dad|father|brother|sister|family|friend)\b", "📞"),
    (r"\b(submit|assignment|homework|study|exam|test|class|lecture|read|book|course)\b", "📚"),
    (r"\b(medicine|pill|pills|doctor|health|clinic|appointment|meds|tablet)\b", "💊"),
    (r"\b(pray|prayer|namaz|salah|asr|fajr|dhuhr|maghrib|isha|duaa|quran)\b", "🤲"),
    (r"\b(walk|stroll)\b", "🚶"),
    (r"\b(exercise|gym|run|workout|yoga|stretching|fitness)\b", "🏃"),
    (r"\b(eat|food|lunch|dinner|breakfast|snack|meal|cook|baking)\b", "🥪"),
    (r"\b(meeting|work|email|office|report|task|project|presentation)\b", "💼"),
    (r"\b(sleep|rest|nap|bedtime|sleepy)\b", "🌙"),
    (r"\b(cat|dog|pet|kitten|puppy|animal)\b", "🐱"),
    (r"\b(laptop|computer|backup|code|software|file)\b", "💻"),
    (r"\b(bill|electricity|rent|card|tax|payment|pay)\b", "💳"),
    (r"\b(buy|grocery|store|shop|shopping|market)\b", "🛒"),
]


def clean_reminder_text(raw_text: str) -> str:
    """
    Cleans raw reminder text by stripping conversational & temporal request prefixes.
    Example:
      'Remind me in 2 minutes to drink water' -> 'Drink water'
      'Remind me to call Mom' -> 'Call Mom'
      'Please remind me to submit assignment' -> 'Submit assignment'
    """
    if not raw_text:
        return "Drink water"

    text = raw_text.strip()

    # Regex patterns for stripping conversational & temporal prefixes
    prefix_patterns = [
        r"^(please\s+)?remind\s+me\s+in\s+[\w\s]+\s+to\s+",
        r"^(please\s+)?remind\s+me\s+at\s+[\w\d:\sAPMapm]+\s+to\s+",
        r"^(please\s+)?remind\s+me\s+on\s+[\w\d\s]+\s+to\s+",
        r"^(please\s+)?remind\s+me\s+to\s+",
        r"^(please\s+)?remind\s+me\s+",
        r"^(please\s+)?set\s+a\s+reminder\s+(to\s+|for\s+)?",
        r"^don't\s+forget\s+to\s+",
        r"^need\s+to\s+",
        r"^in\s+\d+\s+(minute|minutes|hour|hours|day|days)\s+to\s+",
        r"^tomorrow\s+to\s+",
    ]

    for pat in prefix_patterns:
        text = re.sub(pat, "", text, flags=re.IGNORECASE).strip()

    if not text:
        text = raw_text.strip()

    # Capitalize first character nicely
    return text[0].upper() + text[1:] if text else "Drink water"


def select_emoji(text: str) -> str:
    """
    Selects a relevant emoji based on keywords in the cleaned reminder text.
    Fallback: 🔔
    """
    text_lower = text.lower()
    for pattern, emoji in EMOJI_MAP:
        if re.search(pattern, text_lower):
            return emoji
    return "🔔"


def build_companion_body(clean_action: str, emoji: str) -> str:
    """
    Rewrites a clean action into a warm, natural 1-sentence companion reminder.
    Includes specialized primary templates and graceful fallback generation.
    """
    action_lower = clean_action.lower().strip()

    # 1. Specialized Primary Templates
    if "drink water" in action_lower:
        sentence = "Time to drink some water!"
    elif action_lower.startswith("call "):
        person = clean_action[5:].strip()
        sentence = f"Don't forget to call {person}."
    elif action_lower.startswith("submit "):
        item = clean_action[7:].strip()
        sentence = f"It's time to submit your {item}."
    elif action_lower.startswith("take "):
        item = clean_action[5:].strip()
        sentence = f"It's time to take your {item}."
    elif action_lower.startswith("pray "):
        prayer = clean_action[5:].strip()
        sentence = f"It's time to pray {prayer}."
    elif "walk" in action_lower:
        sentence = "Time for a refreshing walk!"
    elif "feed the cat" in action_lower or "feed cat" in action_lower:
        sentence = "Time to feed the cat."
    elif "water the plants" in action_lower or "water plants" in action_lower:
        sentence = "Don't forget to water the plants."
    elif "backup laptop" in action_lower or "back up laptop" in action_lower or "backup computer" in action_lower:
        sentence = "It's time to back up your laptop."
    elif "pay electricity bill" in action_lower or "electricity bill" in action_lower:
        sentence = "Don't forget to pay your electricity bill."
    elif "renew passport" in action_lower:
        sentence = "Don't forget to renew your passport."
    elif action_lower.startswith("eat ") or "lunch" in action_lower or "dinner" in action_lower:
        sentence = f"Don't forget to {action_lower}."
    elif action_lower.startswith("buy "):
        sentence = f"Don't forget to {action_lower}."
    elif action_lower.startswith("check ") or action_lower.startswith("review "):
        sentence = f"Remember to {action_lower}."
    elif action_lower.startswith("it's time") or action_lower.startswith("time to") or action_lower.startswith("don't forget"):
        sentence = clean_action
    else:
        # Smart natural fallback for any custom user task
        words = clean_action.split()
        first_word = words[0].lower() if words else ""
        rest = " ".join(words[1:]) if len(words) > 1 else ""

        if rest and not rest.startswith("the ") and not rest.startswith("a ") and not rest.startswith("an ") and not rest.startswith("my ") and not rest.startswith("your "):
            rest_formatted = f"your {rest}"
        else:
            rest_formatted = rest

        action_phrase = f"{first_word} {rest_formatted}".strip() if rest_formatted else clean_action.lower()

        if first_word in ["renew", "pay", "buy", "clean", "send", "update", "pack", "prepare", "check", "fix", "lock", "charge"]:
            sentence = f"Don't forget to {action_phrase}."
        elif first_word in ["feed", "cook", "make", "start", "finish"]:
            sentence = f"Time to {action_phrase}."
        else:
            sentence = f"It's time to {action_phrase}."

    # Remove double quote marks
    sentence = sentence.replace('"', '').replace('“', '').replace('”', '').strip()

    # Ensure natural sentence ending
    if not sentence.endswith(".") and not sentence.endswith("!"):
        sentence += "."

    return f"{emoji} {sentence}"


def format_companion_notification(moment: Dict[str, Any]) -> Tuple[str, str]:
    """
    Formats a Companion Moment for FCM Push Delivery.
    Title: Fixed '💜 KIKO Reminder'
    Body: Natural, friendly companion sentence with relevant emoji.
    """
    raw_message = moment.get('message', '')

    # 1. Fixed Companion Title
    title = FIXED_TITLE

    # Special milestone moments (e.g., Interview Today) retain custom milestone titles
    moment_type = moment.get('type', 'reminder')
    if moment_type not in ('reminder', 'task', 'check_in') and moment.get('title') and "KIKO" not in moment.get('title', ''):
        title = f"💜 KIKO - {moment.get('title')}"

    # 2. Clean Action & Body Rewriting
    clean_action = clean_reminder_text(raw_message)
    emoji = select_emoji(clean_action)
    body = build_companion_body(clean_action, emoji)

    return title, body
