"""Uzbek & Russian Cyrillic-to-Latin normalizer for search indexing and queries."""

import re

CYRILLIC_TO_LATIN = {
    "а": "a",
    "б": "b",
    "в": "v",
    "г": "g",
    "д": "d",
    "е": "e",
    "ё": "yo",
    "ж": "j",
    "з": "z",
    "и": "i",
    "й": "y",
    "к": "k",
    "л": "l",
    "м": "m",
    "н": "n",
    "о": "o",
    "п": "p",
    "р": "r",
    "с": "s",
    "т": "t",
    "у": "u",
    "ф": "f",
    "х": "x",
    "ц": "ts",
    "ч": "ch",
    "ш": "sh",
    "щ": "sh",
    "ъ": "",
    "ы": "i",
    "ь": "",
    "э": "e",
    "ю": "yu",
    "я": "ya",
    "ў": "o'",
    "қ": "q",
    "ғ": "g'",
    "ҳ": "h",
}

APOSTROPHES = re.compile(r"[’‘ʻʼ`´]")
NON_ALNUM = re.compile(r"[^a-z0-9'\s]+")
WHITESPACE = re.compile(r"\s+")


def normalize_search_text(text: str) -> str:
    """Convert Uzbek/Russian Cyrillic or Latin text to normalized lowercase Latin."""
    if not text:
        return ""
    lowered = APOSTROPHES.sub("'", text.lower())
    converted = "".join(CYRILLIC_TO_LATIN.get(ch, ch) for ch in lowered)
    cleaned = NON_ALNUM.sub(" ", converted)
    return WHITESPACE.sub(" ", cleaned).strip()
