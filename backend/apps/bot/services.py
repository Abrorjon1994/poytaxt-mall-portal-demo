"""Shared Django ORM services for the Poytaxt Telegram bot."""

from typing import Literal

from django.conf import settings
from django.db.models import Prefetch

from apps.directory.models import Category, Order, Product, Promotion, Store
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


def list_store_products(slug: str, limit: int = 12) -> list[Product]:
    return list(
        Product.objects.filter(store__slug=slug, is_active=True, store__is_active=True)
        .select_related("store", "store__floor")
        .prefetch_related("variants", "images")
        .order_by("-in_stock", "price_uzs")[:limit]
    )


def get_product_detail(product_id: int) -> Product | None:
    return (
        Product.objects.filter(pk=product_id, is_active=True, store__is_active=True)
        .select_related("store", "store__floor")
        .prefetch_related("variants", "images")
        .first()
    )


def build_product_url(product: Product) -> str:
    base = getattr(settings, "PUBLIC_WEB_URL", "http://localhost:3000").rstrip("/")
    return f"{base}/products/{product.id}"


def format_product_detail_card(product: Product, lang: Lang = "uz") -> str:
    name = (product.name_ru or product.name_uz) if lang == "ru" else product.name_uz
    desc = (product.description_ru or product.description_uz) if lang == "ru" else (product.description_uz or "")
    variants = list(product.variants.all())
    stock_qty = product.stock_qty if product.in_stock else 0

    if lang == "ru":
        stock_txt = f"В наличии: {stock_qty} шт." if product.in_stock and stock_qty > 0 else "Нет в наличии"
        lines = [
            f"<b>{name}</b>",
            f"Цена: <b>{_format_price_uzs(product.price_uzs, 'ru')}</b>",
            f"Наличие: {stock_txt}",
            f"Магазин: <b>{product.store.name}</b> · {product.store.floor.number}-й этаж",
        ]
        if desc:
            lines.extend(["", desc])
        if variants:
            lines.extend(["", "<b>Варианты:</b>"])
            for v in variants:
                lines.append(
                    f"  • {v.label_ru} — {_format_price_uzs(v.price_uzs, 'ru')} ({v.stock_qty} шт.)"
                )
        return "\n".join(lines)

    stock_txt = f"Omborda: {stock_qty} dona" if product.in_stock and stock_qty > 0 else "Tugagan"
    lines = [
        f"<b>{name}</b>",
        f"Narxi: <b>{_format_price_uzs(product.price_uzs, 'uz')}</b>",
        f"Holati: {stock_txt}",
        f"Do'kon: <b>{product.store.name}</b> · {product.store.floor.number}-qavat",
    ]
    if desc:
        lines.extend(["", desc])
    if variants:
        lines.extend(["", "<b>Variantlar:</b>"])
        for v in variants:
            lines.append(
                f"  • {v.label_uz} — {_format_price_uzs(v.price_uzs, 'uz')} ({v.stock_qty} dona)"
            )
    return "\n".join(lines)


def count_store_products(slug: str) -> int:
    return Product.objects.filter(store__slug=slug, is_active=True, store__is_active=True).count()


def search_products(query: str, limit: int = 6) -> list[Product]:
    normalized = normalize_search_text(query)
    if not normalized:
        return []
    tokens = normalized.split()
    qs = (
        Product.objects.filter(
            is_active=True, store__is_active=True, store__floor__is_active=True
        )
        .select_related("store", "store__floor", "store__category")
        .order_by("-in_stock", "price_uzs")
    )
    matches: list[Product] = []
    for p in qs:
        haystack = normalize_search_text(
            f"{p.name_uz} {p.name_ru} {p.description_uz} {p.description_ru}"
        )
        if all(tok in haystack for tok in tokens):
            matches.append(p)
            if len(matches) >= limit:
                break
    return matches


def _format_price_uzs(amount: int, lang: Lang) -> str:
    formatted = f"{amount:,}".replace(",", " ")
    return f"{formatted} {'сум' if lang == 'ru' else 'so‘m'}"


def format_store_products_message(
    store: Store, products: list[Product], lang: Lang = "uz"
) -> str:
    if not products:
        return (
            f"В магазине <b>{store.name}</b> пока нет опубликованных товаров."
            if lang == "ru"
            else f"<b>{store.name}</b> do'konida hozircha mahsulotlar qo'shilmagan."
        )

    header = (
        f"<b>{store.name}</b> — товары ({len(products)}):"
        if lang == "ru"
        else f"<b>{store.name}</b> — mahsulotlar ({len(products)}):"
    )
    lines = [header, ""]
    for p in products:
        name = (p.name_ru or p.name_uz) if lang == "ru" else p.name_uz
        desc = (p.description_ru or p.description_uz) if lang == "ru" else (p.description_uz or "")
        stock = (
            ("В наличии" if p.in_stock else "Нет в наличии")
            if lang == "ru"
            else ("Mavjud" if p.in_stock else "Tugagan")
        )
        lines.append(f"• <b>{name}</b> — {_format_price_uzs(p.price_uzs, lang)} ({stock})")
        if desc:
            lines.append(f"  <i>{desc}</i>")
    return "\n".join(lines)


def format_product_search_results(
    query: str, products: list[Product], lang: Lang = "uz"
) -> str:
    if lang == "ru":
        lines = [f"По запросу «{query}» найдены товары (<b>{len(products)}</b>):", ""]
        for p in products:
            name = p.name_ru or p.name_uz
            stock = "В наличии" if p.in_stock else "Нет"
            lines.append(
                f"• <b>{name}</b> — {_format_price_uzs(p.price_uzs, 'ru')} ({stock})\n"
                f"  Магазин: <b>{p.store.name}</b> · {p.store.floor.number}-й этаж"
            )
        lines.extend(["", "Нажмите на магазин ниже, чтобы посмотреть детали:"])
        return "\n".join(lines)

    lines = [f"«{query}» bo'yicha topilgan mahsulotlar (<b>{len(products)} ta</b>):", ""]
    for p in products:
        stock = "Mavjud" if p.in_stock else "Tugagan"
        lines.append(
            f"• <b>{p.name_uz}</b> — {_format_price_uzs(p.price_uzs, 'uz')} ({stock})\n"
            f"  Do'kon: <b>{p.store.name}</b> · {p.store.floor.number}-qavat"
        )
    lines.extend(["", "Batafsil ko'rish uchun pastdan do'konni tanlang:"])
    return "\n".join(lines)


ORDER_STATUS_LABELS: dict[str, tuple[str, str]] = {
    "new": ("Yangi (ko'rib chiqilmoqda)", "Новый (на рассмотрении)"),
    "confirmed": ("Tasdiqlandi", "Подтверждён"),
    "ready": ("Olib ketishga tayyor", "Готов к выдаче"),
    "completed": ("Topshirildi", "Выдан"),
    "cancelled": ("Bekor qilindi", "Отменён"),
    "expired": ("Muddati o'tdi", "Истёк срок"),
}


def find_order_by_code(code: str) -> Order | None:
    clean = code.strip().lstrip("#").upper()
    if not clean.startswith(("ORD-", "PX-")):
        return None
    return (
        Order.objects.filter(code__iexact=clean)
        .select_related("store", "store__floor")
        .prefetch_related("items")
        .first()
    )


def format_order_status_message(order: Order, lang: Lang = "uz") -> str:
    label_uz, label_ru = ORDER_STATUS_LABELS.get(order.status, (order.status, order.status))
    status_label = label_ru if lang == "ru" else label_uz
    fulfill = (
        ("Доставка" if order.fulfillment_type == "delivery" else "Самовывоз (бронь)")
        if lang == "ru"
        else ("Yetkazib berish" if order.fulfillment_type == "delivery" else "Do'kondan olib ketish (bron)")
    )
    items_txt = "\n".join(
        f"  • {(it.product_name_ru if lang == 'ru' else it.product_name_uz)} × {it.quantity}"
        for it in order.items.all()
    )
    if lang == "ru":
        lines = [
            f"<b>Заказ #{order.code}</b>",
            f"Статус: <b>{status_label}</b>",
            f"Магазин: <b>{order.store.name}</b> · {order.store.floor.number}-й этаж",
            f"Получение: {fulfill}",
            "",
            "Товары:",
            items_txt,
            "",
            f"Итого: <b>{_format_price_uzs(order.total_uzs, 'ru')}</b>",
        ]
        if order.reject_reason:
            lines.append(f"Причина: {order.reject_reason}")
        return "\n".join(lines)

    lines = [
        f"<b>Buyurtma #{order.code}</b>",
        f"Holati: <b>{status_label}</b>",
        f"Do'kon: <b>{order.store.name}</b> · {order.store.floor.number}-qavat",
        f"Olish usuli: {fulfill}",
        "",
        "Mahsulotlar:",
        items_txt,
        "",
        f"Jami: <b>{_format_price_uzs(order.total_uzs, 'uz')}</b>",
    ]
    if order.reject_reason:
        lines.append(f"Sabab: {order.reject_reason}")
    return "\n".join(lines)


def create_bot_order(
    product_id: int,
    variant_id: int | None,
    customer_name: str,
    customer_phone: str,
    quantity: int = 1,
) -> Order:
    """Create a real pickup reservation Order directly from Telegram chat with atomic stock deduction."""
    from datetime import timedelta

    from django.db import transaction
    from django.utils import timezone

    from apps.directory.models import OrderItem, ProductVariant, generate_order_code

    with transaction.atomic():
        product = (
            Product.objects.select_for_update()
            .select_related("store", "store__floor")
            .get(pk=product_id, is_active=True, store__is_active=True)
        )
        variant = None
        if variant_id:
            variant = ProductVariant.objects.select_for_update().get(
                pk=variant_id, product=product
            )
            if variant.stock_qty < quantity:
                raise ValueError("Omborda yetarli mahsulot yo'q.")
            variant.stock_qty -= quantity
            variant.save(update_fields=["stock_qty"])
            unit_price = variant.price_uzs
        else:
            if not product.in_stock or product.stock_qty < quantity:
                raise ValueError("Omborda yetarli mahsulot yo'q.")
            product.stock_qty -= quantity
            product.in_stock = product.stock_qty > 0
            product.save(update_fields=["stock_qty", "in_stock"])
            unit_price = product.price_uzs

        total = unit_price * quantity
        order = Order.objects.create(
            code=generate_order_code(),
            store=product.store,
            customer_name=customer_name.strip()[:120] or "Telegram mijoz",
            customer_phone=customer_phone.strip()[:40],
            fulfillment_type=Order.FulfillmentType.PICKUP,
            note="Telegram bot orqali bron",
            payment_method=Order.PaymentMethod.ON_PICKUP,
            payment_status=Order.PaymentStatus.UNPAID,
            subtotal_uzs=total,
            delivery_fee_uzs=0,
            total_uzs=total,
            status=Order.Status.NEW,
            expires_at=timezone.now() + timedelta(hours=24),
        )
        OrderItem.objects.create(
            order=order,
            product=product,
            variant=variant,
            product_name_uz=product.name_uz,
            product_name_ru=product.name_ru,
            variant_label_uz=variant.label_uz if variant else "",
            variant_label_ru=variant.label_ru if variant else "",
            unit_price_uzs=unit_price,
            quantity=quantity,
        )
        return order


def build_payment_url(order_code: str) -> str:
    base = getattr(settings, "PUBLIC_WEB_URL", "http://localhost:3000").rstrip("/")
    return f"{base}/pay/{order_code}"


def mark_bot_order_demo_paid(order_code: str, provider: str) -> Order | None:
    from apps.directory.models import PaymentTransaction

    order = Order.objects.filter(code__iexact=order_code.strip().lstrip("#")).select_related("store", "store__floor").prefetch_related("items").first()
    if not order:
        return None
    if provider not in ("click_demo", "payme_demo"):
        provider = "click_demo"
    PaymentTransaction.objects.create(
        order=order,
        provider=provider,
        status=PaymentTransaction.Status.PAID_DEMO,
        amount_uzs=order.total_uzs,
        external_id=f"BOT-DEMO-{order.code}",
    )
    order.payment_method = provider
    order.payment_status = Order.PaymentStatus.PAID_DEMO
    order.save(update_fields=["payment_method", "payment_status", "updated_at"])
    return order


def get_staff_profile_summary(telegram_id: int, lang: Lang = "uz") -> str | None:
    """Role-gated bot access: returns tailored menu summary for linked Tenant/Manager/Analyst accounts."""
    from datetime import timedelta

    from django.utils import timezone

    from apps.accounts.models import UserProfile
    from apps.analytics.models import AnalyticsEvent

    profile = (
        UserProfile.objects.filter(telegram_id=telegram_id, user__is_active=True)
        .select_related("user", "store")
        .first()
    )
    if not profile:
        return None

    if profile.role == UserProfile.Role.TENANT:
        if not profile.store_id:
            return "Sizga do'kon biriktirilmagan." if lang == "uz" else "Магазин не привязан."
        new_cnt = Order.objects.filter(store=profile.store, status=Order.Status.NEW).count()
        pend_cnt = ModerationRequest.objects.filter(
            store=profile.store, status=ModerationRequest.Status.PENDING
        ).count()
        return (
            f"<b>Ijarachi paneli — {profile.store.name}</b>\n"
            f"Yangi buyurtmalar: <b>{new_cnt}</b>\n"
            f"Kutilayotgan so'rovlar: <b>{pend_cnt}</b>\n\n"
            f"Aksiya/yangilanish yuborish:\n"
            f"<code>/update {profile.store.slug} | Matn</code>"
            if lang == "uz"
            else f"<b>Кабинет арендатора — {profile.store.name}</b>\n"
            f"Новые заказы: <b>{new_cnt}</b>\n"
            f"Заявки на проверке: <b>{pend_cnt}</b>\n\n"
            f"Отправить обновление:\n"
            f"<code>/update {profile.store.slug} | Текст</code>"
        )

    if profile.role == UserProfile.Role.CONTENT_MANAGER:
        pend = ModerationRequest.objects.filter(status=ModerationRequest.Status.PENDING).count()
        promos = Promotion.objects.active_now().count()
        new_orders = Order.objects.filter(status=Order.Status.NEW).count()
        return (
            f"<b>Kontent-menejer paneli</b>\n"
            f"Moderatsiya navbati: <b>{pend}</b>\n"
            f"Faol aksiyalar: <b>{promos}</b>\n"
            f"Yangi buyurtmalar: <b>{new_orders}</b>"
            if lang == "uz"
            else f"<b>Панель контент-менеджера</b>\n"
            f"Очередь модерации: <b>{pend}</b>\n"
            f"Активные акции: <b>{promos}</b>\n"
            f"Новые заказы: <b>{new_orders}</b>"
        )

    if profile.role == UserProfile.Role.ANALYST:
        week_ago = timezone.now() - timedelta(days=7)
        events = AnalyticsEvent.objects.filter(created_at__gte=week_ago).count()
        orders = Order.objects.filter(created_at__gte=week_ago).count()
        return (
            f"<b>Analitik hisoboti (7 kun)</b>\n"
            f"Jami hodisalar: <b>{events}</b>\n"
            f"Jami buyurtmalar: <b>{orders}</b>"
            if lang == "uz"
            else f"<b>Отчёт аналитика (7 дней)</b>\n"
            f"Всего событий: <b>{events}</b>\n"
            f"Всего заказов: <b>{orders}</b>"
        )

    return (
        "Admin panel veb-saytda: /panel"
        if lang == "uz"
        else "Админ-панель доступна на сайте: /panel"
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


def consume_telegram_link_token(raw_token: str, telegram_id: int, lang: Lang = "uz") -> tuple[bool, str]:
    """Verify a one-time link token from /start link_<token> and bind telegram_id."""
    from django.utils import timezone
    from apps.accounts.models import TelegramLinkToken, UserProfile

    cleaned = raw_token.strip()
    if not cleaned:
        return (
            False,
            "Неверная ссылка привязки." if lang == "ru" else "Ulash havolasi noto'g'ri.",
        )
    token_obj = (
        TelegramLinkToken.objects.select_related("user")
        .filter(token=cleaned, used_at__isnull=True)
        .first()
    )
    if not token_obj or token_obj.expires_at < timezone.now():
        return (
            False,
            "Ссылка устарела или уже использована. Создайте новую в /panel/settings."
            if lang == "ru"
            else "Ulash havolasi eskirgan yoki ishlatilgan. /panel/settings da yangisini yarating.",
        )

    other = UserProfile.objects.exclude(user=token_obj.user).filter(telegram_id=telegram_id).first()
    if other:
        other.telegram_id = None
        other.save(update_fields=["telegram_id"])

    profile, _ = UserProfile.objects.get_or_create(user=token_obj.user)
    profile.telegram_id = telegram_id
    profile.save(update_fields=["telegram_id"])

    token_obj.used_at = timezone.now()
    token_obj.save(update_fields=["used_at"])

    username = token_obj.user.username
    if lang == "ru":
        return (
            True,
            f"✅ Telegram успешно привязан к аккаунту <b>{username}</b>!\n"
            "Теперь команда /ijarachi или /staff покажет вашу рабочую сводку.",
        )
    return (
        True,
        f"✅ Telegram <b>{username}</b> kabinetiga muvaffaqiyatli ulandi!\n"
        "Endi /ijarachi yoki /staff buyrug'i orqali ishchi ma'lumotlarni ko'rishingiz mumkin.",
    )
