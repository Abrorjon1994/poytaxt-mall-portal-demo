"""aiogram 3 router for the Poytaxt Mall Telegram bot (UZ/RU)."""

from asgiref.sync import sync_to_async
from django.conf import settings
from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    CallbackQuery,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    Message,
    ReplyKeyboardMarkup,
    WebAppInfo,
)

from apps.directory.models import Store

from .services import (
    Lang,
    build_map_url,
    build_payment_url,
    build_product_url,
    consume_telegram_link_token,
    count_store_products,
    create_bot_order,
    find_order_by_code,
    format_no_results_message,
    format_order_status_message,
    format_product_detail_card,
    format_product_search_results,
    format_promos_message,
    format_search_results_list,
    format_store_button_label,
    format_store_card,
    format_store_products_message,
    get_product_detail,
    get_staff_profile_summary,
    get_store_with_promos,
    list_active_promos,
    list_categories,
    list_store_products,
    list_stores_by_category,
    mark_bot_order_demo_paid,
    search_products,
    search_stores,
    submit_tenant_moderation,
)

router = Router()

# In-memory language & active order draft cache for pilot MVP (reset on bot restart).
_USER_LANG: dict[int, Lang] = {}
_PENDING_ORDER: dict[int, dict[str, int | None]] = {}


def _lang(user_id: int | None) -> Lang:
    if user_id is None:
        return "uz"
    return _USER_LANG.get(user_id, "uz")


def _main_keyboard(lang: Lang) -> ReplyKeyboardMarkup:
    public_url = getattr(settings, "PUBLIC_WEB_URL", "").rstrip("/")
    has_https_mini = public_url.lower().startswith("https://")
    mini_url = f"{public_url}/mini"

    if lang == "ru":
        rows: list[list[KeyboardButton]] = []
        if has_https_mini:
            rows.append(
                [KeyboardButton(text="🛍 Открыть Mini App", web_app=WebAppInfo(url=mini_url))]
            )
        rows.extend(
            [
                [KeyboardButton(text="🔍 Магазины"), KeyboardButton(text="🛒 Товары")],
                [KeyboardButton(text="🏷 Акции"), KeyboardButton(text="📦 Мой заказ")],
                [KeyboardButton(text="📍 Адрес"), KeyboardButton(text="🌐 Язык: RU")],
            ]
        )
        return ReplyKeyboardMarkup(
            keyboard=rows,
            resize_keyboard=True,
            input_field_placeholder="Поиск магазина или товара...",
        )

    rows = []
    if has_https_mini:
        rows.append(
            [KeyboardButton(text="🛍 Poytaxt Mini App", web_app=WebAppInfo(url=mini_url))]
        )
    rows.extend(
        [
            [KeyboardButton(text="🔍 Do'konlar"), KeyboardButton(text="🛒 Mahsulotlar")],
            [KeyboardButton(text="🏷 Aksiyalar"), KeyboardButton(text="📦 Buyurtmam")],
            [KeyboardButton(text="📍 Manzil"), KeyboardButton(text="🌐 Til: UZ")],
        ]
    )
    return ReplyKeyboardMarkup(
        keyboard=rows,
        resize_keyboard=True,
        input_field_placeholder="Do'kon yoki mahsulot qidiring...",
    )


def _is_telegram_button_url_allowed(url: str) -> bool:
    """Telegram rejects localhost/127.0.0.1 and non-HTTPS URLs on inline URL buttons."""
    lower = url.lower()
    if "localhost" in lower or "127.0.0.1" in lower:
        return False
    return lower.startswith("https://") or lower.startswith("http://")


def _store_inline_kb(
    store: Store, lang: Lang, product_count: int = 0
) -> InlineKeyboardMarkup | None:
    rows: list[list[InlineKeyboardButton]] = []
    if product_count > 0:
        prod_label = (
            f"Товары ({product_count})" if lang == "ru" else f"Mahsulotlar ({product_count})"
        )
        rows.append(
            [InlineKeyboardButton(text=prod_label, callback_data=f"prods:{store.slug}")]
        )

    url = build_map_url(store)
    if _is_telegram_button_url_allowed(url):
        map_label = "Открыть на карте" if lang == "ru" else "Xaritada ko'rish"
        rows.append([InlineKeyboardButton(text=map_label, url=url)])

    return InlineKeyboardMarkup(inline_keyboard=rows) if rows else None


def _store_card_text(store: Store, lang: Lang, query: str | None = None) -> str:
    text = format_store_card(store, lang, query=query)
    url = build_map_url(store)
    if not _is_telegram_button_url_allowed(url):
        label = "Карта" if lang == "ru" else "Xarita"
        text = f"{text}\n\n{label}: {url}"
    return text


@router.message(CommandStart())
async def cmd_start(message: Message) -> None:
    user_id = message.from_user.id if message.from_user else None
    lang = _lang(user_id)
    # Deep-link support: /start link_<token> (1-click Telegram account linking)
    parts = (message.text or "").split(maxsplit=1)
    if len(parts) == 2 and parts[1].startswith("link_") and user_id:
        raw_token = parts[1].replace("link_", "", 1).strip()
        _ok, reply_text = await sync_to_async(consume_telegram_link_token)(
            raw_token, user_id, lang
        )
        await message.answer(
            reply_text,
            reply_markup=_main_keyboard(lang),
            parse_mode="HTML",
        )
        return
    # Deep-link support: /start order_PX-1001
    if len(parts) == 2 and parts[1].startswith("order_"):
        code = parts[1].replace("order_", "", 1)
        order = await sync_to_async(find_order_by_code)(code)
        if order:
            await message.answer(
                format_order_status_message(order, lang),
                reply_markup=_main_keyboard(lang),
                parse_mode="HTML",
            )
            return
    if lang == "ru":
        text = (
            "Добро пожаловать в <b>Poytaxt</b>!\n\n"
            "Напишите название магазина или товара (латиницей или кириллицей), "
            "или выберите раздел в меню ниже."
        )
    else:
        text = (
            "<b>Poytaxt</b> savdo majmuasiga xush kelibsiz!\n\n"
            "Do'kon yoki tovar nomini yozing (lotin yoki kirillda), "
            "yoki quyidagi menyudan bo'lim tanlang."
        )
    await message.answer(text, reply_markup=_main_keyboard(lang), parse_mode="HTML")


@router.message(F.text.in_({"UZ / RU", "Til: UZ", "Язык: RU", "🌐 Til: UZ", "🌐 Язык: RU"}))
async def toggle_language(message: Message) -> None:
    if not message.from_user:
        return
    next_lang: Lang = "ru" if _lang(message.from_user.id) == "uz" else "uz"
    _USER_LANG[message.from_user.id] = next_lang
    text = (
        "Язык переключён на русский."
        if next_lang == "ru"
        else "Til o'zbek tiliga o'tkazildi."
    )
    await message.answer(text, reply_markup=_main_keyboard(next_lang))


@router.message(F.text.in_({"Buyurtmam", "Мой заказ", "📦 Buyurtmam", "📦 Мой заказ"}))
async def prompt_order_track(message: Message) -> None:
    lang = _lang(message.from_user.id if message.from_user else None)
    text = (
        "Отправьте код вашего заказа (например: <code>ORD-55685</code>), чтобы проверить статус."
        if lang == "ru"
        else "Holatini tekshirish uchun buyurtma kodingizni yuboring (masalan: <code>ORD-55685</code>)."
    )
    await message.answer(text, parse_mode="HTML")


@router.message(F.text.in_({"Mahsulotlar", "Товары", "🛒 Mahsulotlar", "🛒 Товары"}))
async def prompt_products_browse(message: Message) -> None:
    lang = _lang(message.from_user.id if message.from_user else None)
    text = (
        "Напишите название товара (например: <i>лоферы</i>, <i>пальто</i>, <i>круассан</i>) "
        "или выберите категорию ниже:"
        if lang == "ru"
        else "Mahsulot nomini yozing (masalan: <i>lofer</i>, <i>palto</i>, <i>kruassan</i>) "
        "yoki quyidan kategoriyani tanlang:"
    )
    categories = await sync_to_async(list_categories)()
    buttons = [
        [
            InlineKeyboardButton(
                text=c.name_ru if lang == "ru" else c.name_uz,
                callback_data=f"cat:{c.slug}",
            )
        ]
        for c in categories
    ]
    await message.answer(text, reply_markup=InlineKeyboardMarkup(inline_keyboard=buttons), parse_mode="HTML")


@router.message(F.text.in_({"Kategoriyalar", "Do'konlar", "Категории", "Магазины", "🔍 Do'konlar", "🔍 Магазины"}))
async def show_categories(message: Message) -> None:
    lang = _lang(message.from_user.id if message.from_user else None)
    categories = await sync_to_async(list_categories)()
    buttons = [
        [
            InlineKeyboardButton(
                text=c.name_ru if lang == "ru" else c.name_uz,
                callback_data=f"cat:{c.slug}",
            )
        ]
        for c in categories
    ]
    prompt = "Выберите категорию:" if lang == "ru" else "Kategoriyani tanlang:"
    await message.answer(prompt, reply_markup=InlineKeyboardMarkup(inline_keyboard=buttons))


@router.callback_query(F.data.startswith("cat:"))
async def on_category_selected(callback: CallbackQuery) -> None:
    if not callback.message:
        return
    lang = _lang(callback.from_user.id)
    slug = (callback.data or "").split(":", 1)[1]
    stores = await sync_to_async(list_stores_by_category)(slug)
    await callback.answer()
    if not stores:
        text = "В этой категории пока нет магазинов." if lang == "ru" else "Bu kategoriyada do'kon topilmadi."
        await callback.message.answer(text)
        return
    buttons = [
        [
            InlineKeyboardButton(
                text=format_store_button_label(s, lang),
                callback_data=f"store:{s.slug}",
            )
        ]
        for s in stores
    ]
    title = "Магазины в категории:" if lang == "ru" else "Kategoriyadagi do'konlar:"
    await callback.message.answer(title, reply_markup=InlineKeyboardMarkup(inline_keyboard=buttons))


@router.callback_query(F.data.startswith("store:"))
async def on_store_selected(callback: CallbackQuery) -> None:
    if not callback.message:
        return
    lang = _lang(callback.from_user.id)
    slug = (callback.data or "").split(":", 1)[1]
    store = await sync_to_async(get_store_with_promos)(slug)
    await callback.answer()
    if not store:
        return
    prod_count = await sync_to_async(count_store_products)(slug)
    await callback.message.answer(
        _store_card_text(store, lang),
        reply_markup=_store_inline_kb(store, lang, product_count=prod_count),
        parse_mode="HTML",
    )


@router.callback_query(F.data.startswith("prods:"))
async def show_store_products(callback: CallbackQuery) -> None:
    if not callback.message:
        return
    lang = _lang(callback.from_user.id)
    slug = (callback.data or "").split(":", 1)[1]
    store = await sync_to_async(get_store_with_promos)(slug)
    await callback.answer()
    if not store:
        return
    products = await sync_to_async(list_store_products)(slug)
    rows: list[list[InlineKeyboardButton]] = [
        [
            InlineKeyboardButton(
                text=f"{(p.name_ru if lang == 'ru' else p.name_uz)[:32]} · {p.price_uzs:,}".replace(",", " "),
                callback_data=f"prod:{p.id}",
            )
        ]
        for p in products
    ]
    rows.append(
        [
            InlineKeyboardButton(
                text=f"← {store.name}",
                callback_data=f"store:{store.slug}",
            )
        ]
    )
    await callback.message.answer(
        format_store_products_message(store, products, lang),
        reply_markup=InlineKeyboardMarkup(inline_keyboard=rows),
        parse_mode="HTML",
    )


@router.callback_query(F.data.startswith("prod:"))
async def show_product_card(callback: CallbackQuery) -> None:
    if not callback.message:
        return
    lang = _lang(callback.from_user.id)
    raw_id = (callback.data or "").split(":", 1)[1]
    await callback.answer()
    if not raw_id.isdigit():
        return
    product = await sync_to_async(get_product_detail)(int(raw_id))
    if not product:
        return
    text = format_product_detail_card(product, lang)
    url = build_product_url(product)
    rows: list[list[InlineKeyboardButton]] = []
    if product.in_stock and product.stock_qty > 0:
        order_lbl = "Забронировать в Telegram" if lang == "ru" else "Botda buyurtma / bron qilish"
        rows.append([InlineKeyboardButton(text=order_lbl, callback_data=f"ordstart:{product.id}")])
    if _is_telegram_button_url_allowed(url):
        btn_label = "Открыть на сайте" if lang == "ru" else "Saytda ochish"
        rows.append([InlineKeyboardButton(text=btn_label, url=url)])
    rows.append(
        [
            InlineKeyboardButton(
                text=f"← {product.store.name}",
                callback_data=f"prods:{product.store.slug}",
            )
        ]
    )
    await callback.message.answer(
        text,
        reply_markup=InlineKeyboardMarkup(inline_keyboard=rows),
        parse_mode="HTML",
    )


@router.callback_query(F.data.startswith("ordstart:"))
async def start_bot_order(callback: CallbackQuery) -> None:
    if not callback.message:
        return
    uid = callback.from_user.id
    lang = _lang(uid)
    raw_id = (callback.data or "").split(":", 1)[1]
    await callback.answer()
    if not raw_id.isdigit():
        return
    product = await sync_to_async(get_product_detail)(int(raw_id))
    if not product:
        return
    variants = [v for v in product.variants.all() if v.stock_qty > 0]
    if variants:
        rows = [
            [
                InlineKeyboardButton(
                    text=f"{(v.label_ru if lang == 'ru' else v.label_uz)} · {v.price_uzs:,}".replace(",", " "),
                    callback_data=f"ordvar:{product.id}:{v.id}",
                )
            ]
            for v in variants
        ]
        prompt = "Выберите вариант (размер/объём):" if lang == "ru" else "Variantni tanlang (o'lcham/hajm):"
        await callback.message.answer(prompt, reply_markup=InlineKeyboardMarkup(inline_keyboard=rows))
        return

    _PENDING_ORDER[uid] = {"product_id": product.id, "variant_id": None}
    msg = (
        "Отправьте ваш номер телефона (например: <code>+998 90 123 45 67</code>) для оформления брони:"
        if lang == "ru"
        else "Bron qilish uchun telefon raqamingizni yuboring (masalan: <code>+998 90 123 45 67</code>):"
    )
    await callback.message.answer(msg, parse_mode="HTML")


@router.callback_query(F.data.startswith("ordvar:"))
async def pick_bot_order_variant(callback: CallbackQuery) -> None:
    if not callback.message:
        return
    uid = callback.from_user.id
    lang = _lang(uid)
    parts = (callback.data or "").split(":")
    await callback.answer()
    if len(parts) != 3 or not parts[1].isdigit() or not parts[2].isdigit():
        return
    _PENDING_ORDER[uid] = {"product_id": int(parts[1]), "variant_id": int(parts[2])}
    msg = (
        "Отлично! Теперь отправьте ваш номер телефона (например: <code>+998 90 123 45 67</code>):"
        if lang == "ru"
        else "Ajoyib! Endi telefon raqamingizni yuboring (masalan: <code>+998 90 123 45 67</code>):"
    )
    await callback.message.answer(msg, parse_mode="HTML")


@router.callback_query(F.data.startswith("paydemo:"))
async def handle_demo_payment(callback: CallbackQuery) -> None:
    if not callback.message:
        return
    uid = callback.from_user.id
    lang = _lang(uid)
    parts = (callback.data or "").split(":")
    if len(parts) != 3:
        await callback.answer("Noto'g'ri so'rov.", show_alert=True)
        return
    code, provider = parts[1], parts[2]
    try:
        order = await sync_to_async(mark_bot_order_demo_paid)(code, provider)
    except Exception as exc:
        err = f"To'lov xatoligi: {exc}" if lang == "uz" else f"Ошибка оплаты: {exc}"
        await callback.answer(err, show_alert=True)
        return

    provider_label = "Click" if provider == "click_demo" else "Payme"
    await callback.answer(
        f"{provider_label} (Demo) tasdiqlandi!" if lang == "uz" else f"{provider_label} (Demo) подтверждён!"
    )
    header = (
        f"✅ <b>Оплата подтверждена (Demo · {provider_label})!</b> #{order.code}\n\n"
        if lang == "ru"
        else f"✅ <b>To'lov tasdiqlandi (Demo · {provider_label})!</b> #{order.code}\n\n"
    )
    await callback.message.answer(
        header + format_order_status_message(order, lang),
        parse_mode="HTML",
    )


@router.message(F.text.in_({"Aksiyalar", "Акции", "🏷 Aksiyalar", "🏷 Акции"}))
async def show_promos(message: Message) -> None:
    lang = _lang(message.from_user.id if message.from_user else None)
    promos = await sync_to_async(list_active_promos)()
    await message.answer(format_promos_message(promos, lang), parse_mode="HTML")


@router.message(F.text.in_({"Manzil va ish vaqti", "Manzil", "Адрес и часы", "Адрес", "📍 Manzil", "📍 Адрес"}))
async def show_info(message: Message) -> None:
    lang = _lang(message.from_user.id if message.from_user else None)
    if lang == "ru":
        text = (
            "<b>Poytaxt — Торговый центр</b>\n"
            "Адрес: г. Ташкент, Шайхантахурский район (демо)\n"
            "Часы работы: Пн–Пт 10:00–22:00 · Сб–Вс 10:00–23:00\n"
            "Телефон: +998 71 200 00 00"
        )
    else:
        text = (
            "<b>Poytaxt — Savdo majmuasi</b>\n"
            "Manzil: Toshkent sh., Shayxontohur tumani (demo)\n"
            "Ish vaqti: Du–Ju 10:00–22:00 · Sha–Ya 10:00–23:00\n"
            "Telefon: +998 71 200 00 00"
        )
    await message.answer(text, parse_mode="HTML")


@router.message(Command("ijarachi"))
@router.message(Command("staff"))
@router.message(F.text.in_({"Ijarachi rejimi", "Для арендаторов"}))
async def tenant_help(message: Message) -> None:
    user_id = message.from_user.id if message.from_user else 0
    lang = _lang(user_id)
    summary = await sync_to_async(get_staff_profile_summary)(user_id, lang)
    if summary:
        await message.answer(summary, parse_mode="HTML")
        return
    if lang == "ru":
        text = (
            "Этот раздел доступен только сотрудникам и арендаторам.\n\n"
            f"Ваш Telegram ID: <code>{user_id}</code>\n"
            "Привяжите его в личном кабинете на сайте (/panel/settings)."
        )
    else:
        text = (
            "Bu bo'lim faqat ro'yxatdan o'tgan ijarachi va xodimlar uchun.\n\n"
            f"Sizning Telegram ID: <code>{user_id}</code>\n"
            "Uni saytdagi kabinet (/panel/settings) orqali bog'lang."
        )
    await message.answer(text, parse_mode="HTML")


@router.message(Command("update"))
async def handle_tenant_update(message: Message) -> None:
    user_id = message.from_user.id if message.from_user else 0
    lang = _lang(user_id)
    raw = (message.text or "").replace("/update", "", 1).strip()
    if "|" not in raw:
        await tenant_help(message)
        return
    slug, note = raw.split("|", 1)
    try:
        req = await sync_to_async(submit_tenant_moderation)(slug, user_id, note)
    except Store.DoesNotExist:
        text = "Магазин не найден. Проверьте slug." if lang == "ru" else "Do'kon topilmadi. Slug ni tekshiring."
        await message.answer(text)
        return
    except ValueError:
        text = "Текст обновления не может быть пустым." if lang == "ru" else "Yangilanish matni bo'sh bo'lmasin."
        await message.answer(text)
        return
    text = (
        f"Заявка #{req.id} отправлена на модерацию администратору."
        if lang == "ru"
        else f"#{req.id} raqamli so'rovingiz admin moderatsiyasiga yuborildi."
    )
    await message.answer(text)


@router.message(F.text)
async def handle_search(message: Message) -> None:
    uid = message.from_user.id if message.from_user else 0
    lang = _lang(uid)
    query = (message.text or "").strip()

    # Complete pending Telegram in-chat order if user sent a phone number
    if uid in _PENDING_ORDER:
        digits = "".join(ch for ch in query if ch.isdigit())
        if len(digits) >= 7:
            draft = _PENDING_ORDER.pop(uid)
            customer_name = (
                message.from_user.full_name if message.from_user and message.from_user.full_name else "Telegram mijoz"
            )
            try:
                order = await sync_to_async(create_bot_order)(
                    int(draft["product_id"] or 0),
                    draft["variant_id"],
                    customer_name,
                    query,
                    1,
                )
            except Exception as exc:
                await message.answer(
                    f"Ошибка оформления: {exc}" if lang == "ru" else f"Buyurtma xatoligi: {exc}"
                )
                return
            pay_url = build_payment_url(order.code)
            pay_rows: list[list[InlineKeyboardButton]] = [
                [
                    InlineKeyboardButton(
                        text="Click (Demo) to'lash" if lang == "uz" else "Оплатить Click (Demo)",
                        callback_data=f"paydemo:{order.code}:click_demo",
                    ),
                    InlineKeyboardButton(
                        text="Payme (Demo) to'lash" if lang == "uz" else "Оплатить Payme (Demo)",
                        callback_data=f"paydemo:{order.code}:payme_demo",
                    ),
                ]
            ]
            if _is_telegram_button_url_allowed(pay_url):
                pay_rows.append(
                    [
                        InlineKeyboardButton(
                            text="To'lov sahifasi (Demo)" if lang == "uz" else "Страница оплаты (Demo)",
                            url=pay_url,
                        )
                    ]
                )
            await message.answer(
                format_order_status_message(order, lang),
                reply_markup=InlineKeyboardMarkup(inline_keyboard=pay_rows),
                parse_mode="HTML",
            )
            return

    # Check if user typed an order tracking code like #ORD-1001 or legacy #PX-1001
    cleaned_code = query.lstrip("#").upper()
    if cleaned_code.startswith(("ORD-", "PX-")):
        order = await sync_to_async(find_order_by_code)(cleaned_code)
        if order:
            await message.answer(format_order_status_message(order, lang), parse_mode="HTML")
        else:
            not_found = (
                f"Заказ #{cleaned_code} не найден. Проверьте код."
                if lang == "ru"
                else f"#{cleaned_code} raqamli buyurtma topilmadi. Kodni tekshiring."
            )
            await message.answer(not_found)
        return

    # Check direct product matches first when user types a specific product (e.g. lofer, kruassan, palto)
    product_hits = await sync_to_async(search_products)(query)
    results = await sync_to_async(search_stores)(query)

    if not results and product_hits:
        seen: set[str] = set()
        buttons: list[list[InlineKeyboardButton]] = []
        for p in product_hits:
            if p.store.slug in seen:
                continue
            seen.add(p.store.slug)
            buttons.append(
                [
                    InlineKeyboardButton(
                        text=f"{p.store.name} · {p.store.floor.number}-{'этаж' if lang == 'ru' else 'qavat'}",
                        callback_data=f"store:{p.store.slug}",
                    )
                ]
            )
        await message.answer(
            format_product_search_results(query, product_hits, lang),
            reply_markup=InlineKeyboardMarkup(inline_keyboard=buttons),
            parse_mode="HTML",
        )
        return

    if not results:
        categories = await sync_to_async(list_categories)()
        buttons = [
            [
                InlineKeyboardButton(
                    text=c.name_ru if lang == "ru" else c.name_uz,
                    callback_data=f"cat:{c.slug}",
                )
            ]
            for c in categories
        ]
        await message.answer(
            format_no_results_message(query, lang),
            reply_markup=InlineKeyboardMarkup(inline_keyboard=buttons),
            parse_mode="HTML",
        )
        return

    if len(results) == 1:
        store = results[0]
        prod_count = await sync_to_async(count_store_products)(store.slug)
        await message.answer(
            _store_card_text(store, lang, query=query),
            reply_markup=_store_inline_kb(store, lang, product_count=prod_count),
            parse_mode="HTML",
        )
        return

    buttons = [
        [
            InlineKeyboardButton(
                text=format_store_button_label(s, lang),
                callback_data=f"store:{s.slug}",
            )
        ]
        for s in results
    ]
    await message.answer(
        format_search_results_list(query, results, lang),
        reply_markup=InlineKeyboardMarkup(inline_keyboard=buttons),
        parse_mode="HTML",
    )
