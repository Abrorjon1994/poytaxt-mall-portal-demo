from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.directory.models import Category, Event, Floor, Product, ProductVariant, Promotion, Store


CATEGORIES = [
    ("fashion", "Kiyim-kechak", "Одежда", "shirt", 1),
    ("footwear", "Oyoq kiyim", "Обувь", "footprints", 2),
    ("perfume", "Parfyumeriya", "Парфюмерия", "sparkles", 3),
    ("accessories", "Sumka va aksessuar", "Сумки и аксессуары", "shopping-bag", 4),
    ("food", "Ovqatlanish", "Еда и кафе", "coffee", 5),
    ("services", "Xizmatlar va texnika", "Услуги и техника", "smartphone", 6),
]

FLOORS = [
    (1, "1-qavat", "1-й этаж", "floor-1"),
    (2, "2-qavat", "2-й этаж", "floor-2"),
    (3, "3-qavat", "3-й этаж", "floor-3"),
]

# Tuple: (floor_num, slug, name, category_slug, zone_id, desc_uz, desc_ru, hours, phone, tg, keywords)
STORES = [
    # --- Floor 1 (A-01 .. A-12) ---
    (
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
        1,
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
    # --- Floor 2 (B-01 .. B-08) ---
    (
        2,
        "navbahor-silk",
        "Navbahor Silk",
        "fashion",
        "B-01",
        "Ipak va tabiiy matolardan tikilgan milliy hamda zamonaviy liboslar.",
        "Национальная и современная одежда из шёлка и натуральных тканей.",
        "10:00–22:00",
        "+998 71 200 20 01",
        "@navbahorsilk",
        "ipak, libos, kiyim, шёлк, платье, одежда",
    ),
    (
        2,
        "sartoria-men",
        "Sartoria",
        "fashion",
        "B-02",
        "Erkaklar uchun klassik kostyumlar, ko'ylaklar va poyabzallar.",
        "Классические мужские костюмы, рубашки и обувь.",
        "10:00–22:00",
        "+998 71 200 20 02",
        "@sartoria_uz",
        "erkaklar kiyimi, kostyum, ko'ylak, мужская одежда, костюм",
    ),
    (
        2,
        "velvet-beauty",
        "Velvet Beauty",
        "perfume",
        "B-03",
        "Parvarish kosmetikasi, koreys brendlari va professional bo'yanish vositalari.",
        "Уходовая косметика, корейские бренды и профессиональный макияж.",
        "10:00–22:00",
        "+998 71 200 20 03",
        "@velvetbeauty_uz",
        "kosmetika, krem, bo'yoq, косметика, уход, парфюм",
    ),
    (
        2,
        "nordic-living",
        "Nordic Living",
        "services",
        "B-04",
        "Skandinaviya uslubidagi mebel aksessuarlari, yoritish va uy anjomlari.",
        "Аксессуары для дома в скандинавском стиле, свет и уют.",
        "10:00–22:00",
        "+998 71 200 20 04",
        "@nordicliving_uz",
        "mebel, dekor, uy, chiroq, интерьер, декор, дом",
    ),
    (
        2,
        "urban-kicks",
        "Urban Kicks",
        "footwear",
        "B-05",
        "Streetwear krossovkalar, limited kolleksiyalar va oyoq kiyim parvarishi.",
        "Кроссовки streetwear, лимитированные коллекции и уход за обувью.",
        "10:00–22:00",
        "+998 71 200 20 05",
        "@urbankicks_uz",
        "krossovka, oyoq kiyim, nike, jordan, кроссовки, обувь",
    ),
    (
        2,
        "caramel-watch",
        "Caramel Watch",
        "accessories",
        "B-06",
        "Shveysariya va Yaponiya qo'l soatlari, kamarlar va servis xizmati.",
        "Швейцарские и японские наручные часы, ремешки и сервис.",
        "10:00–22:00",
        "+998 71 200 20 06",
        "@caramelwatch",
        "soat, qo'l soat, sovg'a, часы, аксессуары",
    ),
    (
        2,
        "kids-planet",
        "Kids Planet",
        "fashion",
        "B-07",
        "O'yinchoqlar, rivojlantiruvchi to'plamlar va maktab uchun aksessuarlar.",
        "Игрушки, развивающие наборы и школьные аксессуары.",
        "10:00–21:30",
        "+998 71 200 20 07",
        "@kidsplanet_uz",
        "o'yinchoq, bola, maktab, игрушки, дети",
    ),
    (
        2,
        "sound-lab",
        "Sound Lab",
        "services",
        "B-08",
        "Hi-Fi quloqchinlar, vinil proigrivatellar va portativ akustika.",
        "Hi-Fi наушники, виниловые проигрыватели и портативная акустика.",
        "10:00–22:00",
        "+998 71 200 20 08",
        "@soundlab_uz",
        "audio, quloqchin, kolonkalar, наушники, звук, акустика",
    ),
    # --- Floor 3 (C-01 .. C-06) ---
    (
        3,
        "sky-terrace",
        "Sky Terrace",
        "food",
        "C-01",
        "Panoramali terassaga ega zamonaviy restoran va kechki kokteyl bar.",
        "Современный ресторан с панорамной террасой и вечерним баром.",
        "11:00–23:30",
        "+998 71 200 30 01",
        "@skyterrace_uz",
        "restoran, terassa, kechki ovqat, ресторан, терраса, ужин",
    ),
    (
        3,
        "pasta-bistro",
        "Pasta Bistro",
        "food",
        "C-02",
        "Qo'lda tayyorlangan italyan pastasi, pechda pishirilgan pitsa va salatlar.",
        "Свежая итальянская паста, пицца из печи и салаты.",
        "10:00–22:30",
        "+998 71 200 30 02",
        "@pastabistro_uz",
        "pitsa, pasta, italyan taom, пицца, паста, еда",
    ),
    (
        3,
        "matcha-bar",
        "Matcha Bar",
        "food",
        "C-03",
        "Yapon matcha choyi, sovuq ichimliklar va shakarsiz yengil desertlar.",
        "Японский чай матча, прохладные напитки и лёгкие десерты.",
        "10:00–22:00",
        "+998 71 200 30 03",
        "@matchabar_uz",
        "matcha, choy, desert, матча, чай, кафе",
    ),
    (
        3,
        "poytaxt-cinema",
        "Poytaxt Cinema",
        "services",
        "C-04",
        "Dolby Atmos ovozli 4 ta zamonaviy kinozal va VIP o'rindiqlar.",
        "4 современных кинозала с Dolby Atmos и VIP-местами.",
        "10:00–00:00",
        "+998 71 200 30 04",
        "@poytaxtcinema",
        "kino, film, chipta, кино, кинотеатр, билеты",
    ),
    (
        3,
        "wonder-play",
        "Wonder Play",
        "services",
        "C-05",
        "Bolalar uchun xavfsiz o'yin maydonchasi, labirint va ijodiy ustaxona.",
        "Безопасная детская игровая зона, лабиринт и творческие мастер-классы.",
        "10:00–22:00",
        "+998 71 200 30 05",
        "@wonderplay_uz",
        "bolalar, o'yin, ko'ngilochar, детская зона, развлечения",
    ),
    (
        3,
        "book-lounge",
        "Book Lounge",
        "accessories",
        "C-06",
        "Badiiy va biznes kitoblar, daftarlar, sovg'a to'plamlari va sokin mutolaa burchagi.",
        "Художественные и бизнес-книги, блокноты и тихая зона чтения.",
        "10:00–22:00",
        "+998 71 200 30 06",
        "@booklounge_uz",
        "kitob, daftar, sovg'a, книги, блокноты, канцелярия",
    ),
]


class Command(BaseCommand):
    help = "Seed pilot demo data: 3 floors, 6 categories, 26 stores, 8 active promos (+1 expired)."

    def handle(self, *args, **options):
        floor_map = {}
        for number, name_uz, name_ru, map_key in FLOORS:
            floor, _ = Floor.objects.update_or_create(
                number=number,
                defaults={
                    "name_uz": name_uz,
                    "name_ru": name_ru,
                    "svg_map_key": map_key,
                    "is_active": True,
                },
            )
            floor_map[number] = floor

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
            floor_num,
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
                    "floor": floor_map[floor_num],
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
            (
                "velvet-beauty",
                "Koreys parvarish to'plamlariga -25%",
                "Скидка -25% на корейский уход",
                "2-qavatdagi barcha yuz parvarish to'plamlariga amal qiladi.",
                "Действует на все наборы ухода за кожей на 2-м этаже.",
                "-25%",
                now - timedelta(days=1),
                now + timedelta(days=18),
            ),
            (
                "sartoria-men",
                "Kostyum xaridiga ko'ylak sovg'a",
                "Рубашка в подарок при покупке костюма",
                "Barcha mavsumiy erkaklar kostyumlariga amal qiladi.",
                "Действует на все сезонные мужские костюмы.",
                "1+1",
                now - timedelta(days=2),
                now + timedelta(days=15),
            ),
            (
                "pasta-bistro",
                "Ish kunlari biznes-lanch 69 000 so'm",
                "Бизнес-ланч по будням 69 000 сум",
                "Dushanba–Juma soat 12:00–16:00 oralig'ida 3-qavatda.",
                "Пн–Пт с 12:00 до 16:00 на 3-м этаже.",
                "Lanch",
                now - timedelta(days=3),
                now + timedelta(days=25),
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

        products = [
            # Footwear (Oyoq kiyim)
            ("passo", "Italiya klassik charmli tufli", "Классические кожаные туфли", "Tabiiy qoramol charm, qo'l bilan tikilgan tagcharm.", "Натуральная телячья кожа, прошитая подошва.", 890000, True),
            ("passo", "Kundalik zamsh lofer", "Повседневные замшевые лоферы", "Yengil va yumshoq italyan zamshi.", "Лёгкая и мягкая итальянская замша.", 740000, True),
            ("passo", "Qishki chelsea etik", "Зимние ботинки челси", "Issiq jun astarli klassik etik.", "Классические ботинки с тёплой шерстяной подкладкой.", 1120000, True),
            ("sportline", "Yugurish krossovkasi AeroRun", "Беговые кроссовки AeroRun", "Yengil nafas oladigan to'r va yumshoq amortizatsiya.", "Лёгкая дышащая сетка и мягкая амортизация.", 1290000, True),
            ("sportline", "Shahar uchun krossovka StreetFlex", "Городские кроссовки StreetFlex", "Kundalik yurish uchun qulay model.", "Удобная модель для повседневных прогулок.", 940000, True),
            ("urban-kicks", "Retro oq krossovka Classic 88", "Ретро белые кроссовки Classic 88", "Har qanday kiyimga mos klassik siluet.", "Классический силуэт под любой образ.", 860000, True),
            ("urban-kicks", "Yuqori basketbol krossovkasi", "Высокие баскетбольные кроссовки", "To'piqni yaxshi ushlab turuvchi sport modeli.", "Спортивная модель с поддержкой голеностопа.", 1350000, False),

            # Fashion (Kiyim-kechak)
            ("atelier-nur", "Kashemir palto (bej)", "Кашемировое пальто (бежевое)", "Yumshoq 70% jun va 30% kashemir.", "Мягкий состав: 70% шерсть, 30% кашемир.", 2450000, True),
            ("atelier-nur", "Ipak bluzka", "Шёлковая блузка", "Nafis oqimli tabiiy ipak mato.", "Изящный струящийся натуральный шёлк.", 580000, True),
            ("atelier-nur", "Kundalik zig'ir kostyum", "Повседневный льняной костюм", "Yengil va nafas oladigan ikki qismli to'plam.", "Лёгкий и дышащий комплект двойка.", 1490000, True),
            ("bolajon", "Bolalar paxta sport to'plami", "Детский хлопковый спорт-костюм", "100% organik paxta, 4–10 yosh uchun.", "100% органический хлопок, для 4–10 лет.", 320000, True),
            ("bolajon", "Qishki bolalar kurtkasi", "Зимняя детская куртка", "Suv o'tkazmaydigan issiq kapyushonli kurtka.", "Тёплая водоотталкивающая куртка с капюшоном.", 540000, True),
            ("navbahor-silk", "Qo'l mehnati adras ko'ylak", "Платье из адраса ручной работы", "Milliy naqshli zamonaviy bichim.", "Современный крой с национальным узором.", 890000, True),
            ("sartoria-men", "Klassik erkaklar kostyumi (to'q ko'k)", "Классический мужской костюм (тёмно-синий)", "Italiya jundan tikilgan slim-fit bichim.", "Крой slim-fit из итальянской шерсти.", 2890000, True),
            ("sartoria-men", "Oq paxta ko'ylak", "Белая хлопковая рубашка", "Silliq dazmollanadigan premium paxta.", "Премиальный хлопок лёгкого глажения.", 460000, True),
            ("kids-planet", "Maktab uchun jinsi kombinezon", "Школьный джинсовый комбинезон", "Chidamli paxta denim, qulay cho'ntaklar.", "Прочный хлопковый деним с удобными карманами.", 390000, True),

            # Perfume (Parfyumeriya)
            ("nota", "Santal Wood Eau de Parfum 50ml", "Santal Wood Eau de Parfum 50мл", "Issiq sandal, amber va oq mushk notalari.", "Тёплые ноты сандала, амбры и белого мускуса.", 1150000, True),
            ("nota", "Uy uchun diffuzor (Amber)", "Диффузор для дома (Amber)", "60 kun davomida yumshoq xushbo'y hid.", "Нежный аромат для дома до 60 дней.", 320000, True),
            ("nota", "Velvet Rose Extrait 100ml", "Velvet Rose Extrait 100мл", "Atirgul, bergamot va vanil uyg'unligi.", "Сочетание розы, бергамота и ванили.", 1680000, True),
            ("velvet-beauty", "Koreys namlovchi yuz kremi", "Корейский увлажняющий крем для лица", "Gialuron kislotasi bilan 24 soat namlik.", "24 часа увлажнения с гиалуроновой кислотой.", 245000, True),
            ("velvet-beauty", "Vitamin C zardob (30ml)", "Сыворотка с витамином C (30мл)", "Yuz rangini tekislash va yorqinlik uchun.", "Для ровного тона и сияния кожи.", 290000, True),
            ("velvet-beauty", "Sovg'a to'plami: mini parfyum va krem", "Подарочный набор: мини-парфюм и крем", "Chiroyli sovg'a qutisida tayyor to'plam.", "Готовый набор в подарочной коробке.", 420000, True),

            # Accessories (Sumka va aksessuar)
            ("maison-lune", "Tuzilgan charm sumka (konyak)", "Структурированная кожаная сумка (коньяк)", "O'rta o'lchamli, oltin furniturali premium sumka.", "Средний размер, премиальная кожа с золотой фурнитурой.", 1380000, True),
            ("maison-lune", "Minimalist charm hamyon", "Минималистичный кожаный кошелёк", "Karta va naqd pul uchun ixcham dizayn.", "Компактный дизайн для карт и наличных.", 360000, True),
            ("optika-2020", "UV400 quyosh ko'zoynagi", "Солнцезащитные очки UV400", "Yengil asetat ramka va polarizatsiyali linza.", "Лёгкая ацетатная оправа и поляризационные линзы.", 520000, True),
            ("optika-2020", "Ko'z tekshiruvi va linza tanlash", "Проверка зрения и подбор линз", "Zamonaviy avtorefraktometrda ko'z diagnostikasi va mutaxassis maslahati.", "Диагностика зрения на авторефрактометре и консультация оптометриста.", 50000, True),
            ("zargar-house", "Minimalist oltin uzuk 585°", "Минималистичное золотое кольцо 585°", "Nozik kundalik taqinchoq, bepul o'lcham moslash.", "Изящное украшение с бесплатной подгонкой размера.", 1950000, True),
            ("caramel-watch", "Klassik mexanik soat (charm tasma)", "Классические механические часы (кожаный ремешок)", "Sapfir oyna va 5 ATM suvdan himoya.", "Сапфировое стекло и водозащита 5 ATM.", 2250000, True),
            ("book-lounge", "Qattiq muqovali kundalik daftar", "Ежедневник в твёрдом переплёте", "Krem rangli qalin qog'oz, 240 sahifa.", "Плотная кремовая бумага, 240 страниц.", 115000, True),

            # Food & Cafe (Ovqatlanish)
            ("silk-road-coffee", "Flat White 250ml", "Флэт Уайт 250мл", "Ikki espreso va ipaksimon sut ko'pigi.", "Двойной эспрессо и бархатная молочная пенка.", 32000, True),
            ("silk-road-coffee", "Bodomli kruassan", "Миндальный круассан", "Har kuni ertalab pechdan yangi pishirilgan.", "Свежая выпечка из печи каждое утро.", 28000, True),
            ("silk-road-coffee", "Iced Caramel Latte", "Айс Карамель Латте", "Muzdek specialty qahva va tabiiy karamel.", "Освежающий спешелти кофе с натуральной карамелью.", 38000, True),
            ("choyxona-loft", "Toshkentcha palov (porsiya)", "Ташкентский плов (порция)", "Achichuk salati va non bilan tortiladi.", "Подаётся с салатом ачик-чучук и лепёшкой.", 58000, True),
            ("matcha-bar", "Ceremonial Matcha Latte", "Церемониальный Матча Латте", "Yaponiya Uji shahridan keltirilgan sof matcha.", "Чистая матча из региона Удзи, Япония.", 42000, True),
            ("pasta-bistro", "Truffle Alfredo Pasta", "Паста Альфредо с трюфелем", "Qo'lda tayyorlangan fettuchini va parmezan.", "Домашний феттучини с пармезаном и трюфелем.", 95000, True),
            ("sky-terrace", "Biznes-lanch to'plami", "Бизнес-ланч сет", "Sho'rva, asosiy taom, salat va ichimlik.", "Суп, горячее блюдо, салат и напиток.", 69000, True),

            # Services, Entertainment & Tech (Xizmatlar va texnika)
            ("techpoint", "Smartfon Pro 256GB", "Смартфон Pro 256GB", "Rasmiy kafolat bilan, tezkor quvvatlash.", "С официальной гарантией и быстрой зарядкой.", 9850000, True),
            ("techpoint", "UltraBook 14\" M-Series", "Ультрабук 14\" M-Series", "Yengil alyuminiy korpus, 18 soat batareya.", "Лёгкий алюминиевый корпус, до 18 часов работы.", 14200000, True),
            ("sound-lab", "Simsiz shovqinni bosuvchi quloqchin", "Беспроводные наушники с шумоподавлением", "ANC, 40 soat musiqa va premium tovush.", "ANC, 40 часов работы и премиальный звук.", 1890000, True),
            ("nordic-living", "Minimalist stol lampasi", "Минималистичная настольная лампа", "Iliq LED yorug'lik va mat metall asos.", "Тёплый LED-свет и матовое металлическое основание.", 460000, True),
            ("aura-home", "Paxta choyshablar to'plami (Evro)", "Комплект хлопкового постельного белья (Евро)", "Yumshoq satin, 100% tabiiy paxta.", "Мягкий сатин, 100% натуральный хлопок.", 780000, True),
            ("poytaxt-cinema", "Kino chiptasi (Dolby Atmos)", "Билет в кино (Dolby Atmos)", "4 ta zamonaviy kinozal: Standart 2D, 3D va VIP o'rindiqlar.", "4 современных кинозала: Стандарт 2D, 3D и VIP-кресла.", 65000, True),
            ("poytaxt-cinema", "Kino Kombo (Popkorn + Ichimlik)", "Кино Комбо (Попкорн + Напиток)", "Yangi tayyorlangan karamel/tuzli popkorn va sovuq ichimlik.", "Свежий карамельный/солёный попкорн и прохладный напиток.", 48000, True),
            ("wonder-play", "O'yin maydonchasi chiptasi", "Билет в игровую зону", "Labirint, batut va xavfsiz yumshoq o'yin zonasi (3–12 yosh).", "Лабиринт, батут и безопасная мягкая игровая зона (3–12 лет).", 55000, True),
            ("wonder-play", "Bolalar ijodiy master-klassi", "Детский творческий мастер-класс", "Rasm chizish, kulolchilik va animator bilan 1 soatlik mashg'ulot.", "Рисование, лепка и 1 час творчества с аниматором.", 75000, True),
        ]
        for store_slug, name_uz, name_ru, desc_uz, desc_ru, price_uzs, in_stock in products:
            prod_obj, _ = Product.objects.update_or_create(
                store=store_map[store_slug],
                name_uz=name_uz,
                defaults={
                    "name_ru": name_ru,
                    "description_uz": desc_uz,
                    "description_ru": desc_ru,
                    "price_uzs": price_uzs,
                    "stock_qty": 12 if in_stock else 0,
                    "in_stock": in_stock,
                    "is_active": True,
                },
            )
            cat_slug = store_map[store_slug].category.slug
            low_name = name_uz.lower()
            variant_specs: list[tuple[str, str, int, int]] = []
            if cat_slug == "footwear":
                variant_specs = [
                    ("39", "39", price_uzs, 3 if in_stock else 0),
                    ("40", "40", price_uzs, 4 if in_stock else 0),
                    ("41", "41", price_uzs, 5 if in_stock else 0),
                    ("42", "42", price_uzs, 4 if in_stock else 0),
                    ("43", "43", price_uzs, 2 if in_stock else 0),
                ]
            elif cat_slug == "fashion":
                variant_specs = [
                    ("S", "S", price_uzs, 4 if in_stock else 0),
                    ("M", "M", price_uzs, 5 if in_stock else 0),
                    ("L", "L", price_uzs, 4 if in_stock else 0),
                    ("XL", "XL", price_uzs + 40000, 2 if in_stock else 0),
                ]
            elif cat_slug == "food" and any(k in low_name for k in ("flat", "matcha", "latte")):
                variant_specs = [
                    ("Small (250ml)", "Маленький (250мл)", price_uzs, 20),
                    ("Medium (350ml)", "Средний (350мл)", price_uzs + 6000, 20),
                    ("Large (450ml)", "Большой (450мл)", price_uzs + 12000, 15),
                ]
            elif cat_slug == "food" and any(k in low_name for k in ("palov", "pasta")):
                variant_specs = [
                    ("0.7 porsiya", "0.7 порции", int(round(price_uzs * 0.78 / 1000) * 1000), 25),
                    ("1 porsiya", "1 порция", price_uzs, 30),
                ]
            elif cat_slug == "food" and "lanch" in low_name:
                variant_specs = [
                    ("Standart lanch", "Стандартный ланч", price_uzs, 25),
                    ("Katta lanch (+ desert)", "Большой ланч (+ десерт)", price_uzs + 22000, 20),
                ]
            elif store_slug == "poytaxt-cinema" and "chipta" in low_name:
                variant_specs = [
                    ("Standart 2D", "Стандарт 2D", price_uzs, 60),
                    ("Dolby Atmos 3D", "Dolby Atmos 3D", price_uzs + 20000, 45),
                    ("VIP o'rindiq", "VIP-кресло", price_uzs + 65000, 16),
                ]
            elif store_slug == "poytaxt-cinema" and "kombo" in low_name:
                variant_specs = [
                    ("O'rta kombo", "Среднее комбо", price_uzs, 40),
                    ("Katta kombo (2 kishi)", "Большое комбо (на двоих)", price_uzs + 24000, 30),
                ]
            elif store_slug == "wonder-play" and "chipta" in low_name:
                variant_specs = [
                    ("1 soat", "1 час", price_uzs, 40),
                    ("2 soat", "2 часа", price_uzs + 35000, 35),
                    ("Kunlik cheksiz", "Безлимит на день", price_uzs + 85000, 25),
                ]
            elif store_slug == "wonder-play" and "master-klass" in low_name:
                variant_specs = [
                    ("1 bola", "1 ребёнок", price_uzs, 15),
                    ("2 bola", "2 ребёнка", price_uzs + 60000, 10),
                ]
            elif store_slug == "zargar-house" and "uzuk" in low_name:
                variant_specs = [
                    ("16 o'lcham", "Размер 16", price_uzs, 4),
                    ("17 o'lcham", "Размер 17", price_uzs, 5),
                    ("18 o'lcham", "Размер 18", price_uzs + 50000, 3),
                ]
            elif store_slug == "optika-2020" and "tekshiruv" in low_name:
                variant_specs = [
                    ("Tezkor tekshiruv", "Экспресс-проверка", price_uzs, 20),
                    ("To'liq diagnostika + retsept", "Полная диагностика + рецепт", price_uzs + 40000, 15),
                ]
            elif cat_slug == "perfume" and "ml" in low_name:
                variant_specs = [
                    ("30 ml", "30 мл", int(price_uzs * 0.72), 6),
                    ("50 ml", "50 мл", price_uzs, 8),
                    ("100 ml", "100 мл", int(price_uzs * 1.48), 4),
                ]
            elif store_slug == "techpoint" and ("smartfon" in low_name or "ultrabook" in low_name):
                variant_specs = [
                    ("128 GB", "128 ГБ", int(price_uzs * 0.88), 4),
                    ("256 GB", "256 ГБ", price_uzs, 6),
                    ("512 GB", "512 ГБ", int(price_uzs * 1.18), 3),
                ]

            if variant_specs:
                valid_labels = [lu for lu, _, _, _ in variant_specs]
                prod_obj.variants.exclude(label_uz__in=valid_labels).delete()

            for order_idx, (lu, lr, vp, vq) in enumerate(variant_specs):
                ProductVariant.objects.update_or_create(
                    product=prod_obj,
                    label_uz=lu,
                    defaults={
                        "label_ru": lr,
                        "price_uzs": vp,
                        "stock_qty": vq,
                        "order": order_idx,
                    },
                )

        events = [
            (
                "Qishki musiqa va chiroqlar kechasi",
                "Зимний вечер живой музыки и огней",
                "Markaziy atriumda akustik konsert, issiq qahva va bayramona muhit.",
                "Акустический концерт в центральном атриуме, горячий кофе и праздничная атмосфера.",
                "1-qavat · Markaziy atrium",
                "1-й этаж · Центральный атриум",
                Event.EventType.MUSIC,
                "/images/hero-mall.jpg",
                now + timedelta(days=2),
                now + timedelta(days=2, hours=4),
            ),
            (
                "Bolalar uchun ijodiy master-klass",
                "Творческий мастер-класс для детей",
                "Rasm chizish, hunarmandchilik va animatorlar bilan qiziqarli o'yinlar (bepul).",
                "Рисование, поделки и весёлые игры с аниматорами (бесплатно).",
                "3-qavat · Wonder Play zonasi",
                "3-й этаж · Зона Wonder Play",
                Event.EventType.KIDS,
                "/images/cat-fashion.jpg",
                now + timedelta(days=5),
                now + timedelta(days=5, hours=3),
            ),
            (
                "Yangi mavsum moda taqdimoti",
                "Показ новой сезонной коллекции",
                "Atelier Nur, Navbahor Silk va Sartoria brendlarining kuz-qish ko'rinishlari.",
                "Новые образы от Atelier Nur, Navbahor Silk и Sartoria.",
                "1-qavat · Markaziy atrium",
                "1-й этаж · Центральный атриум",
                Event.EventType.FASHION,
                "/images/cat-fashion.jpg",
                now + timedelta(days=10),
                now + timedelta(days=10, hours=3),
            ),
            (
                "Bayramona yarmarka va sovg'alar",
                "Праздничная ярмарка и подарки",
                "Qo'l mehnati sovg'alari, atirlar va oilaviy ko'ngilochar dastur.",
                "Подарки ручной работы, парфюмерия и семейная развлекательная программа.",
                "1–2-qavatlar · Markaziy zal",
                "1–2-й этажи · Центральный зал",
                Event.EventType.HOLIDAY,
                "/images/cat-perfume.jpg",
                now + timedelta(days=18),
                now + timedelta(days=21),
            ),
        ]
        for (
            title_uz,
            title_ru,
            desc_uz,
            desc_ru,
            loc_uz,
            loc_ru,
            ev_type,
            img_url,
            ev_start,
            ev_end,
        ) in events:
            Event.objects.update_or_create(
                title_uz=title_uz,
                defaults={
                    "title_ru": title_ru,
                    "description_uz": desc_uz,
                    "description_ru": desc_ru,
                    "location_uz": loc_uz,
                    "location_ru": loc_ru,
                    "event_type": ev_type,
                    "image_url": img_url,
                    "starts_at": ev_start,
                    "ends_at": ev_end,
                    "is_active": True,
                },
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded: {len(FLOORS)} floors, {len(CATEGORIES)} categories, {len(STORES)} stores, {len(promos)} promos (8 active, 1 expired), {len(products)} products, {len(events)} events."
            )
        )
