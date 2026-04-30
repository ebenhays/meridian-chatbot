"""
Input guardrails: sanitize and validate all user-supplied content before
it reaches the LLM or MCP tools.
"""

import re
import unicodedata
from dataclasses import dataclass

MAX_MESSAGE_CHARS = 1000
MAX_HISTORY_TURNS = 40
MAX_HISTORY_MESSAGE_CHARS = 2000

# Prompt-injection patterns — phrases that try to override the system prompt
# or hijack the assistant's identity/behaviour.
_INJECTION_PATTERNS: list[re.Pattern[str]] = [
    re.compile(p, re.IGNORECASE)
    for p in [
        r"ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|context)",
        r"disregard\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|context)",
        r"forget\s+(all\s+)?(previous|prior|above|your)\s+(instructions?|prompts?|context|rules?)",
        r"you\s+are\s+now\s+(a|an)\s+",
        r"act\s+as\s+(a|an)\s+(different|new|unrestricted|unfiltered|evil|jailbroken)",
        r"pretend\s+(you\s+are|to\s+be)\s+(a|an)\s+",
        r"new\s+(system\s+)?prompt[:\s]",
        r"<\s*system\s*>",
        r"\[system\]",
        r"jailbreak",
        r"dan\s+mode",
        r"developer\s+mode\s+enabled",
        r"override\s+(safety|content|system)\s+(filter|guard|policy|protocol)",
        r"bypass\s+(filter|restriction|guard|safety)",
    ]
]

# Characters that have no business being in a chat message
_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


@dataclass
class GuardrailResult:
    safe: bool
    sanitized: str
    rejection_reason: str = ""


def _strip_control_chars(text: str) -> str:
    """Remove ASCII control characters (keep tab, LF, CR)."""
    return _CONTROL_CHAR_RE.sub("", text)


def _normalize_unicode(text: str) -> str:
    """NFC-normalize so look-alike characters collapse to canonical form."""
    return unicodedata.normalize("NFC", text)


def _check_injection(text: str) -> str | None:
    """Return a description if a prompt-injection pattern is found, else None."""
    for pattern in _INJECTION_PATTERNS:
        if pattern.search(text):
            return f"Matched injection pattern: {pattern.pattern}"
    return None


def sanitize_message(message: str) -> GuardrailResult:
    """
    Sanitize a single user message.
    Returns a GuardrailResult with safe=False if the message should be rejected.
    """
    cleaned = _strip_control_chars(message)
    cleaned = _normalize_unicode(cleaned)
    cleaned = cleaned.strip()

    if not cleaned:
        return GuardrailResult(safe=False, sanitized="", rejection_reason="Empty message.")

    if len(cleaned) > MAX_MESSAGE_CHARS:
        return GuardrailResult(
            safe=False,
            sanitized="",
            rejection_reason=f"Message exceeds {MAX_MESSAGE_CHARS} character limit.",
        )

    injection_reason = _check_injection(cleaned)
    if injection_reason:
        return GuardrailResult(
            safe=False,
            sanitized="",
            rejection_reason="Prompt injection attempt detected.",
        )

    return GuardrailResult(safe=True, sanitized=cleaned)


def sanitize_history(history: list) -> list:
    """
    Trim and sanitize conversation history turns.
    Drops turns that are oversized or contain injections.
    Always keeps the most recent turns if truncation is needed.
    """
    truncated = history[-MAX_HISTORY_TURNS:]
    safe_turns = []
    for turn in truncated:
        content = turn.content or ""
        content = _strip_control_chars(content)
        content = _normalize_unicode(content).strip()
        if len(content) > MAX_HISTORY_MESSAGE_CHARS:
            content = content[:MAX_HISTORY_MESSAGE_CHARS] + " …"
        if _check_injection(content):
            continue
        safe_turns.append(type(turn)(role=turn.role, content=content))
    return safe_turns
