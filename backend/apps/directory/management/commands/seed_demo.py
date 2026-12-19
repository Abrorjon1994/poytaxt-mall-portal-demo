from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.directory.models import Category, Floor, Promotion, Store


CATEGORIES = [
    ("fashion", "Kiyim-kechak", "Одежда", "shirt", 1),
    ("footwear", "Oyoq kiyim", "Обувь", "footprints", 2),
    ("perfume", "Parfyumeriya", "Парфюмерия", "sparkles", 3),
    ("accessories", "Sumka va aksessuar", "Сумки и аксессуары", "shopping-bag", 4),
    ("food", "Ovqatlanish", "Еда и кафе", "coffee", 5),
    ("services", "Xizmatlar va texnika", "Услуги и техника", "smartphone", 6),
]

STORES = [
    (
        "atelier-nur",
        "Atelier Nur",
        "fashion",
        "A-01",
        "Ayollar uchun zamonaviy liboslar, kashemir palto va mavsumiy kolleksiyalar.",
        "Современная женская одежда, кашемировые пальто и сезонные коллекции.",
        "10:00–22:00",
        "+998 71 200 10 01",
        "@ateliernur_uz",
        "ayollar kiyimi, palto, libos, ателье, женская одежда, платье",
    ),
    (
        "passo",
        "Passo",
        "footwear",
        "A-02",
        "Italiya dizaynidagi klassik va kundalik charmdan tikilgan oyoq kiyimlar.",
        "Классическая и повседневная кожаная обувь в итальянском стиле.",
        "10:00–22:00",
        "+998 71 200 10 02",
        "@passo_shoes",
        "oyoq kiyim, tufli, krossovka, оёқ кийим, обувь, ботинки",
    ),
    (
        "maison-lune",
        "Maison Lune",
        "accessories",
        "A-03",
        "Tabiiy charmdan sumkalar, hamyonlar va zamonaviy aksessuarlar butigi.",
        "Бутик кожаных сумок, кошельков и современных аксессуаров.",
        "10:00–22:00",
        "+998 71 200 10 03",
        "@maisonlune_uz",
        "sumka, hamyon, aksessuar, сумка, кошелёк, ремень",
    ),
    (
        "nota",
        "Nota",
        "perfume",
        "A-04",
        "Nisha va klassik parfyumeriya, uy uchun xushbo'y hidlar va sovg'a to'plamlari.",
        "Нишевая и классическая парфюмерия, ароматы для дома и подарочные наборы.",
        "10:00–22:00",
        "+998 71 200 10 04",
        "@nota_parfum",
        "atir, parfyum, sovg'a, атир, духи, парфюмерия",
    ),
    (
        "bolajon",
        "Bolajon",
        "fashion",
        "A-05",
        "Bolalar va o'smirlar uchun qulay, tabiiy paxtadan tikilgan kiyimlar.",
        "Удобная одежда из натурального хлопка для детей и подростков.",
        "10:00–21:30",
        "+998 71 200 10 05",
        "@bolajon_kids",
        "bolalar kiyimi, o'smirlar, болалар, детская одежда",
    ),
    (
        "optika-2020",
        "Optika 20/20",
        "accessories",
        "A-06",
        "Quyoshdan himoya va ko'rish ko'zoynaklari, bepul ko'z tekshiruvi.",
        "Солнцезащитные и оптические очки, бесплатная проверка зрения.",
        "10:00–22:00",
        "+998 71 200 10 06",
        "@optika2020_uz",
        "ko'zoynak, optika, linza, кўзойнак, очки, оптика",
    ),
    (
        "silk-road-coffee",
        "Silk Road Coffee",
        "food",
        "A-07",
        "Yangi qovurilgan specialty qahva, kruassanlar va mualliflik desertlari.",
        "Свежеобжаренный спешелти кофе, круассаны и авторские десерты.",
        "09:00–23:00",
        "+998 71 200 10 07",
        "@silkroadcoffee",
        "kofe, qahva, desert, kafe, кофе, кофейня, выпечка",
    ),
    (
        "choyxona-loft",
        "Choyxona Loft",
        "food",
        "A-08",
        "Milliy va yevropa taomlari, oilaviy tushlik va shinam kechki ovqat.",
        "Национальная и европейская кухня, семейные обеды и уютные ужины.",
        "10:00–23:00",
        "+998 71 200 10 08",
        "@choyxonaloft",
        "restoran, ovqat, taom, choy, ресторан, еда, обед",
    ),
    (
        "sportline",
        "SportLine",
        "footwear",
        "A-09",
        "Yugurish va fitnes uchun krossovkalar, sport kiyimlari va jihozlar.",
        "Кроссовки для бега и фитнеса, спортивная одежда и аксессуары.",
        "10:00–22:00",
        "+998 71 200 10 09",
        "@sportline_uz",
        "sport, krossovka, adidas, nike, кроссовки, спорт",
    ),
    (
        "techpoint",
        "TechPoint",
        "services",
        "A-10",
        "Smartfonlar, quloqchinlar, original aksessuarlar va tezkor servis.",
        "Смартфоны, наушники, оригинальные аксессуары и быстрый сервис.",
        "10:00–22:00",
        "+998 71 200 10 10",
        "@techpoint_uz",
        "telefon, texnika, smartfon, quloqchin, телефон, электроника",
    ),
    (
        "zargar-house",
        "Zargar House",
        "accessories",
        "A-11",
        "Oltin va kumush zargarlik buyumlari, nikoh uzuklari va sovg'a qutilari.",
        "Ювелирные изделия из золота и серебра, обручальные кольца.",
        "10:00–21:00",
        "+998 71 200 10 11",
        "@zargarhouse",
        "oltin, kumush, uzuk, zargar, золото, серебро, ювелирка",
    ),
    (
        "aura-home",
        "Aura Home",
        "services",
        "A-12",
        "Uy uchun tekstil, keramika, chiroqlar va minimalistik dekor buyumlari.",
        "Домашний текстиль, керамика, светильники и минималистичный декор.",
        "10:00–22:00",
        "+998 71 200 10 12",
        "@aurahome_uz",
        "uy, dekor, tekstil, idish, дом, декор, посуда",
    ),
]


class Command(BaseCommand):
    help = "Seed pilot demo data: 1 floor, 6 categories, 12 stores, 5 active promos (+1 expired)."

    def handle(self, *args, **options):
        floor, _ = Floor.objects.update_or_create(
            number=1,
            defaults={
                "name_uz": "1-qavat",
                "name_ru": "1-й этаж",
                "svg_map_key": "floor-1",
                "is_active": True,
            },
        )

        cat_map = {}
        for slug, name_uz, name_ru, icon, order in CATEGORIES:
            cat, _ = Category.objects.update_or_create(
                slug=slug,
                defaults={
                    "name_uz": name_uz,
                    "name_ru": name_ru,
                    "icon": icon,
                    "order": order,
                },
            )
            cat_map[slug] = cat

        store_map = {}
        for (
            slug,
            name,
            cat_slug,
            zone_id,
            desc_uz,
            desc_ru,
            hours,
            phone,
            tg,
            keywords,
        ) in STORES:
            store, _ = Store.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "category": cat_map[cat_slug],
                    "floor": floor,
                    "zone_id": zone_id,
                    "description_uz": desc_uz,
                    "description_ru": desc_ru,
                    "working_hours": hours,
                    "phone": phone,
                    "telegram_handle": tg,
                    "keywords": keywords,
                    "is_active": True,
                },
            )
            store_map[slug] = store

        now = timezone.now()
        promos = [
            (
                "atelier-nur",
                "Qishki kolleksiyaga -20% chegirma",
                "Скидка -20% на зимнюю коллекцию",
                "Barcha kashemir palto va sviterlar uchun amal qiladi.",
                "Действует на все кашемировые пальто и свитеры.",
                "-20%",
                now - timedelta(days=2),
                now + timedelta(days=20),
            ),
            (
                "passo",
                "Ikkinchi juft oyoq kiyimga -30%",
                "Скидка -30% на вторую пару обуви",
                "Bir chekda ikki juft xarid qilinganda arzonrog'iga chegirma.",
                "При покупке двух пар в одном чеке скидка на вторую пару.",
                "-30%",
                now - timedelta(days=1),
                now + timedelta(days=14),
            ),
            (
                "nota",
                "Sovg'a to'plami bilan mini-atir bepul",
                "Мини-аромат в подарок к набору",
                "50 ml dan katta atir xarid qilgan xaridorlarga 5 ml sovg'a.",
                "При покупке флакона от 50 мл миниатюра 5 мл в подарок.",
                "Sovg'a",
                now - timedelta(days=3),
                now + timedelta(days=10),
            ),
            (
                "silk-road-coffee",
                "Ertalabki qahva + kruassan 45 000 so'm",
                "Утренний кофе + круассан за 45 000 сум",
                "Har kuni soat 09:00 dan 12:00 gacha amal qiladi.",
                "Действует ежедневно с 09:00 до 12:00.",
                "Kombo",
                now - timedelta(days=5),
                now + timedelta(days=30),
            ),
            (
                "sportline",
                "Yangi mavsum krossovkalariga -15%",
                "Скидка -15% на кроссовки нового сезона",
                "Tanlangan yugurish va kundalik modellarga chegirma.",
                "Скидка на избранные беговые и повседневные модели.",
                "-15%",
                now - timedelta(days=1),
                now + timedelta(days=12),
            ),
            # Expired promotion — must NOT appear in /api/promos/
            (
                "techpoint",
                "Kuzgi aksiya (tugagan)",
                "Осенняя акция (завершена)",
                "Muddati tugagan demo aksiya.",
                "Завершённая демо-акция.",
                "-10%",
                now - timedelta(days=30),
                now - timedelta(days=5),
            ),
        ]

        for (
            store_slug,
            title_uz,
            title_ru,
            desc_uz,
            desc_ru,
            badge,
            starts_at,
            ends_at,
        ) in promos:
            Promotion.objects.update_or_create(
                store=store_map[store_slug],
                title_uz=title_uz,
                defaults={
                    "title_ru": title_ru,
                    "description_uz": desc_uz,
                    "description_ru": desc_ru,
                    "discount_label": badge,
                    "starts_at": starts_at,
                    "ends_at": ends_at,
                    "is_active": True,
                },
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded: 1 floor, {len(CATEGORIES)} categories, {len(STORES)} stores, {len(promos)} promos (5 active, 1 expired)."
            )
        )
