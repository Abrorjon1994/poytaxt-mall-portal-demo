"""Shared Django ORM services for the Poytaxt Telegram bot."""

from typing import Literal

from django.conf import settings
from django.db.models import Prefetch

from apps.directory.models import Category, Promotion, Store
from apps.directory.translit import normalize_search_text
from apps.moderation.models import ModerationRequest

Lang = Literal["uz", "ru"]


def build_map_url(store: Store) -> str:
    base = getattr(settings, "PUBLIC_WEB_URL", "http://localhost:3000").rstrip("/")
    return f"{base}/map?floor={store.floor.number}&store={store.zone_id}"


def _active_promos_prefetch() -> Prefetch:
    return Prefetch(
        "promotions",
        queryset=Promotion.objects.active_now(),
        to_attr="active_promos_list",
    )


def _get_store_active_promos(store: Store) -> list[Promotion]:
    if hasattr(store, "active_promos_list"):
        return store.active_promos_list
    return list(store.promotions.active_now())


def search_stores(query: str, limit: int = 8) -> list[Store]:
    normalized = normalize_search_text(query)
    if not normalized:
        return []
    qs = (
        Store.objects.filter(is_active=True, floor__is_active=True)
        .select_related("category", "floor")
        .prefetch_related(_active_promos_prefetch())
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
        .select_related("category", "floor")
        .prefetch_related(_active_promos_prefetch())[:limit]
    )


def list_active_promos(limit: int = 10) -> list[Promotion]:
    return list(
        Promotion.objects.active_now()
        .select_related("store", "store__floor")[:limit]
    )


def get_store_with_promos(slug: str) -> Store | None:
    return (
        Store.objects.filter(slug=slug, is_active=True)
        .select_related("category", "floor")
        .prefetch_related(_active_promos_prefetch())
        .first()
    )


def _short_desc(store: Store, lang: Lang, max_len: int = 64) -> str:
    raw = (store.description_ru if lang == "ru" else store.description_uz) or ""
    raw = raw.strip().rstrip(".")
    if len(raw) <= max_len:
        return raw
    return raw[: max_len - 1].rsplit(" ", 1)[0] + "…"


def format_store_button_label(store: Store, lang: Lang = "uz") -> str:
    floor_word = "этаж" if lang == "ru" else "qavat"
    promos = _get_store_active_promos(store)
    badge = promos[0].discount_label if promos and promos[0].discount_label else ""
    label = f"{store.name} · {store.floor.number}-{floor_word}"
    if badge:
        label = f"{label} · {badge}"
    return label


def format_store_card(store: Store, lang: Lang = "uz", query: str | None = None) -> str:
    promos = _get_store_active_promos(store)
    if lang == "ru":
        cat = store.category.name_ru or store.category.name_uz
        desc = store.description_ru or store.description_uz
        lines: list[str] = []
        if query:
            lines.append(f"По запросу «{query}» найден 1 магазин — вот он:")
            lines.append("")
        lines.extend([
            f"<b>{store.name}</b>",
            f"Категория: {cat}",
            f"Этаж: {store.floor.number}-й этаж",
            f"Часы работы: {store.working_hours}",
        ])
        if store.phone:
            lines.append(f"Телефон: {store.phone}")
        if store.telegram_handle:
            lines.append(f"Telegram: {store.telegram_handle}")
        if desc:
            lines.extend(["", desc])
        if promos:
            p = promos[0]
            badge = f"{p.discount_label} — " if p.discount_label else ""
            lines.extend(["", f"<b>Акция:</b> {badge}{p.title_ru}"])
        return "\n".join(lines)

    cat = store.category.name_uz or store.category.name_ru
    desc = store.description_uz or store.description_ru
    lines = []
    if query:
        lines.append(f"«{query}» bo'yicha 1 ta do'kon topildi — mana shu:")
        lines.append("")
    lines.extend([
        f"<b>{store.name}</b>",
        f"Kategoriya: {cat}",
        f"Qavat: {store.floor.number}-qavat",
        f"Ish vaqti: {store.working_hours}",
    ])
    if store.phone:
        lines.append(f"Telefon: {store.phone}")
    if store.telegram_handle:
        lines.append(f"Telegram: {store.telegram_handle}")
    if desc:
        lines.extend(["", desc])
    if promos:
        p = promos[0]
        badge = f"{p.discount_label} — " if p.discount_label else ""
        lines.extend(["", f"<b>Aksiya:</b> {badge}{p.title_uz}"])
    return "\n".join(lines)


def format_search_results_list(query: str, stores: list[Store], lang: Lang = "uz") -> str:
    if lang == "ru":
        lines = [
            f"По запросу «{query}» найдено магазинов: <b>{len(stores)}</b>. Какой вам подходит?",
            "",
        ]
        for s in stores:
            promos = _get_store_active_promos(s)
            promo_txt = ""
            if promos and promos[0].discount_label:
                promo_txt = f" · <b>{promos[0].discount_label}</b>"
            desc = _short_desc(s, "ru")
            desc_txt = f" · {desc}" if desc else ""
            lines.append(f"• <b>{s.name}</b> — {s.floor.number}-й этаж{desc_txt}{promo_txt}")
        lines.extend(["", "Выберите магазин ниже или уточните запрос:"])
        return "\n".join(lines)

    lines = [
        f"«{query}» bo'yicha <b>{len(stores)} ta do'kon</b> topildi. Qaysi biri sizga mos?",
        "",
    ]
    for s in stores:
        promos = _get_store_active_promos(s)
        promo_txt = ""
        if promos and promos[0].discount_label:
            promo_txt = f" · <b>{promos[0].discount_label}</b>"
        desc = _short_desc(s, "uz")
        desc_txt = f" · {desc}" if desc else ""
        lines.append(f"• <b>{s.name}</b> — {s.floor.number}-qavat{desc_txt}{promo_txt}")
    lines.extend(["", "Pastdan birini tanlang yoki aniqroq yozib ko'ring:"])
    return "\n".join(lines)


def format_no_results_message(query: str, lang: Lang = "uz") -> str:
    if lang == "ru":
        return (
            f"К сожалению, магазин с товаром «{query}» не найден.\n\n"
            "Но у нас есть другие разделы — посмотрите категории ниже:"
        )
    return (
        f"Afsuski, «{query}» sotadigan do'kon topilmadi.\n\n"
        "Lekin bizda boshqa qiziqarli bo'limlar bor — quyidagi kategoriyalardan birini ko'rishingiz mumkin:"
    )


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
