"""Shared Django ORM services for the Poytaxt Telegram bot."""

from typing import Literal

from django.conf import settings

from apps.directory.models import Category, Promotion, Store
from apps.directory.translit import normalize_search_text
from apps.moderation.models import ModerationRequest

Lang = Literal["uz", "ru"]


def build_map_url(store: Store) -> str:
    base = getattr(settings, "PUBLIC_WEB_URL", "http://localhost:3000").rstrip("/")
    return f"{base}/map?floor={store.floor.number}&store={store.zone_id}"


def search_stores(query: str, limit: int = 8) -> list[Store]:
    normalized = normalize_search_text(query)
    if not normalized:
        return []
    qs = Store.objects.filter(is_active=True, floor__is_active=True).select_related(
        "category", "floor"
    )
    for token in normalized.split():
        qs = qs.filter(search_text__icontains=token)
    return list(qs[:limit])


def list_categories() -> list[Category]:
    return list(Category.objects.all())


def list_stores_by_category(slug: str, limit: int = 12) -> list[Store]:
    return list(
        Store.objects.filter(
            is_active=True, floor__is_active=True, category__slug=slug
        )
        .select_related("category", "floor")[:limit]
    )


def list_active_promos(limit: int = 10) -> list[Promotion]:
    return list(
        Promotion.objects.active_now()
        .select_related("store", "store__floor")[:limit]
    )


def format_store_card(store: Store, lang: Lang = "uz") -> str:
    if lang == "ru":
        cat = store.category.name_ru or store.category.name_uz
        desc = store.description_ru or store.description_uz
        lines = [
            f"<b>{store.name}</b>",
            f"Категория: {cat}",
            f"Этаж: {store.floor.number}-й этаж",
            f"Часы работы: {store.working_hours}",
        ]
        if store.phone:
            lines.append(f"Телефон: {store.phone}")
        if store.telegram_handle:
            lines.append(f"Telegram: {store.telegram_handle}")
        if desc:
            lines.extend(["", desc])
        return "\n".join(lines)

    cat = store.category.name_uz or store.category.name_ru
    desc = store.description_uz or store.description_ru
    lines = [
        f"<b>{store.name}</b>",
        f"Kategoriya: {cat}",
        f"Qavat: {store.floor.number}-qavat",
        f"Ish vaqti: {store.working_hours}",
    ]
    if store.phone:
        lines.append(f"Telefon: {store.phone}")
    if store.telegram_handle:
        lines.append(f"Telegram: {store.telegram_handle}")
    if desc:
        lines.extend(["", desc])
    return "\n".join(lines)


def format_promos_message(promos: list[Promotion], lang: Lang = "uz") -> str:
    if not promos:
        return (
            "На данный момент действующих акций нет."
            if lang == "ru"
            else "Hozircha amaldagi aksiyalar yo'q."
        )
    header = "<b>Действующие акции:</b>" if lang == "ru" else "<b>Amaldagi aksiyalar:</b>"
    lines = [header, ""]
    for p in promos:
        title = p.title_ru if lang == "ru" else p.title_uz
        badge = f"[{p.discount_label}] " if p.discount_label else ""
        floor_word = "этаж" if lang == "ru" else "qavat"
        lines.append(
            f"• {badge}<b>{title}</b>\n  {p.store.name} ({p.store.floor.number}-{floor_word})"
        )
    return "\n".join(lines)


def submit_tenant_moderation(
    store_slug: str,
    tg_user_id: int | str,
    note_text: str,
) -> ModerationRequest:
    """Create a pending ModerationRequest from a tenant bot message."""
    store = Store.objects.get(slug=store_slug.strip().lower(), is_active=True)
    cleaned = note_text.strip()
    if not cleaned:
        raise ValueError("Update text cannot be empty.")
    return ModerationRequest.objects.create(
        store=store,
        submitted_by_tg_id=str(tg_user_id),
        payload_json={"message": cleaned, "source": "telegram_bot"},
        status=ModerationRequest.Status.PENDING,
    )
