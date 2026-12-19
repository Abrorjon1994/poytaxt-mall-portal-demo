"""aiogram 3 router for the Poytaxt Mall Telegram bot (UZ/RU)."""

from asgiref.sync import sync_to_async
from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    CallbackQuery,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    Message,
    ReplyKeyboardMarkup,
)

from apps.directory.models import Store

from .services import (
    Lang,
    build_map_url,
    format_no_results_message,
    format_promos_message,
    format_search_results_list,
    format_store_button_label,
    format_store_card,
    get_store_with_promos,
    list_active_promos,
    list_categories,
    list_stores_by_category,
    search_stores,
    submit_tenant_moderation,
)

router = Router()

# In-memory language cache for pilot MVP (reset on bot restart).
_USER_LANG: dict[int, Lang] = {}


def _lang(user_id: int | None) -> Lang:
    if user_id is None:
        return "uz"
    return _USER_LANG.get(user_id, "uz")


def _main_keyboard(lang: Lang) -> ReplyKeyboardMarkup:
    if lang == "ru":
        return ReplyKeyboardMarkup(
            keyboard=[
                [KeyboardButton(text="Категории"), KeyboardButton(text="Акции")],
                [KeyboardButton(text="Адрес и часы"), KeyboardButton(text="Для арендаторов")],
                [KeyboardButton(text="UZ / RU")],
            ],
            resize_keyboard=True,
        )
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text="Kategoriyalar"), KeyboardButton(text="Aksiyalar")],
            [KeyboardButton(text="Manzil va ish vaqti"), KeyboardButton(text="Ijarachi rejimi")],
            [KeyboardButton(text="UZ / RU")],
        ],
        resize_keyboard=True,
    )


def _is_telegram_button_url_allowed(url: str) -> bool:
    """Telegram rejects localhost/127.0.0.1 and non-HTTPS URLs on inline URL buttons."""
    lower = url.lower()
    if "localhost" in lower or "127.0.0.1" in lower:
        return False
    return lower.startswith("https://") or lower.startswith("http://")


def _store_inline_kb(store: Store, lang: Lang) -> InlineKeyboardMarkup | None:
    url = build_map_url(store)
    if not _is_telegram_button_url_allowed(url):
        return None
    label = "Открыть на карте" if lang == "ru" else "Xaritada ko'rish"
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text=label, url=url)]]
    )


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


@router.message(F.text == "UZ / RU")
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


@router.message(F.text.in_({"Kategoriyalar", "Категории"}))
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
    await callback.message.answer(
        _store_card_text(store, lang),
        reply_markup=_store_inline_kb(store, lang),
        parse_mode="HTML",
    )


@router.message(F.text.in_({"Aksiyalar", "Акции"}))
async def show_promos(message: Message) -> None:
    lang = _lang(message.from_user.id if message.from_user else None)
    promos = await sync_to_async(list_active_promos)()
    await message.answer(format_promos_message(promos, lang), parse_mode="HTML")


@router.message(F.text.in_({"Manzil va ish vaqti", "Адрес и часы"}))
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
@router.message(F.text.in_({"Ijarachi rejimi", "Для арендаторов"}))
async def tenant_help(message: Message) -> None:
    lang = _lang(message.from_user.id if message.from_user else None)
    if lang == "ru":
        text = (
            "<b>Режим арендатора</b>\n"
            "Отправьте изменение в формате:\n"
            "<code>/update store-slug | Текст акции или обновления</code>\n\n"
            "Пример:\n<code>/update passo | Скидка -25% на всю обувь</code>\n"
            "Заявка попадёт в очередь модерации администратора."
        )
    else:
        text = (
            "<b>Ijarachi rejimi</b>\n"
            "Yangilanish yoki aksiyani quyidagi formatda yuboring:\n"
            "<code>/update store-slug | Aksiya yoki o'zgarish matni</code>\n\n"
            "Misol:\n<code>/update passo | Barcha poyabzallarga -25% chegirma</code>\n"
            "So'rov admin moderatsiya navbatiga tushadi."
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
    lang = _lang(message.from_user.id if message.from_user else None)
    query = (message.text or "").strip()
    results = await sync_to_async(search_stores)(query)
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
        await message.answer(
            _store_card_text(store, lang, query=query),
            reply_markup=_store_inline_kb(store, lang),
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
