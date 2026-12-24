"""Server-side Telegram WebApp (Mini App) initData HMAC-SHA256 verification.

Follows the official Telegram Bot API specification:
https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
"""

from __future__ import annotations

import hashlib
import hmac
import json
import time
from typing import Any
from urllib.parse import parse_qsl


class TelegramWebAppAuthError(ValueError):
    """Raised when Telegram WebApp initData fails signature or freshness checks."""


def verify_telegram_webapp_init_data(
    init_data: str,
    bot_token: str,
    *,
    max_age_seconds: int = 86400,
    now_ts: int | None = None,
) -> dict[str, Any]:
    """Validate Telegram Mini App ``initData`` query string using HMAC-SHA256.

    Returns parsed fields (``auth_date``, ``query_id``, ``user`` dict) on success.
    Raises ``TelegramWebAppAuthError`` if the signature, format, or freshness is invalid.
    """
    if not bot_token or not bot_token.strip():
        raise TelegramWebAppAuthError("Telegram bot token is not configured.")
    if not init_data or not isinstance(init_data, str):
        raise TelegramWebAppAuthError("Missing init_data.")

    try:
        pairs = parse_qsl(init_data, keep_blank_values=True, strict_parsing=True)
    except ValueError as exc:
        raise TelegramWebAppAuthError("Malformed init_data query string.") from exc

    data: dict[str, str] = dict(pairs)
    received_hash = data.pop("hash", "")
    if not received_hash:
        raise TelegramWebAppAuthError("Missing hash in init_data.")

    data_check_string = "\n".join(f"{k}={v}" for k, v in sorted(data.items()))
    secret_key = hmac.new(
        b"WebAppData", bot_token.strip().encode("utf-8"), hashlib.sha256
    ).digest()
    expected_hash = hmac.new(
        secret_key, data_check_string.encode("utf-8"), hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(expected_hash, received_hash):
        raise TelegramWebAppAuthError("Invalid init_data signature.")

    raw_auth_date = data.get("auth_date", "")
    try:
        auth_date = int(raw_auth_date)
    except (TypeError, ValueError) as exc:
        raise TelegramWebAppAuthError("Invalid auth_date in init_data.") from exc

    current = int(time.time()) if now_ts is None else now_ts
    if auth_date > current + 300:
        raise TelegramWebAppAuthError("init_data auth_date is in the future.")
    if current - auth_date > max_age_seconds:
        raise TelegramWebAppAuthError("init_data has expired.")

    user_payload: dict[str, Any] | None = None
    if "user" in data:
        try:
            parsed = json.loads(data["user"])
            if not isinstance(parsed, dict) or "id" not in parsed:
                raise ValueError("user must be an object with id")
            user_payload = parsed
        except (json.JSONDecodeError, ValueError) as exc:
            raise TelegramWebAppAuthError("Invalid user JSON in init_data.") from exc

    return {
        "auth_date": auth_date,
        "query_id": data.get("query_id", ""),
        "user": user_payload,
    }
