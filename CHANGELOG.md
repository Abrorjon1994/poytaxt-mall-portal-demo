# Changelog

Notable changes to this project. Newest first. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions: [SemVer](https://semver.org/).

## 2026-12-27 — Unique Store Covers, Carousel Swipe, Cinema/Playground Tickets & Tenant Variant CRUD (1.22.0)

### Added
- **26/26 unique store covers (2-tier WebP):** generated 10 bespoke boutique interiors and curated 6 verified interior photos (`frontend/public/images/stores/*.{thumb,full}.webp`) plus 4 signature food covers so every store card and promo card displays a unique photo
- **4-photo interactive store gallery** on `/stores/[slug]` combining the store's unique cover with deduplicated product visuals
- **Mouse drag-to-swipe** in `HorizontalCarousel` (desktop `pointerdown`/`pointermove` with click-suppression after drag, plus native touch swipe)
- **Cinema, playground, optics & food offerings (`seed_demo` — 45 offerings across all 26 stores):** `poytaxt-cinema` tickets (`Standart 2D`, `Dolby Atmos 3D`, `VIP o'rindiq`) & combo, `wonder-play` time passes (`1 soat`, `2 soat`, `Kunlik cheksiz`) & kids workshop, `choyxona-loft` & `pasta-bistro` portions (`0.7 porsiya`, `1 porsiya`), `zargar-house` ring sizes (`16–18`), and `optika-2020` eye exam service
- **Domain-aware store section headings:** `"Seanslar va chiptalar"`, `"Tariflar va chiptalar"`, `"Menyu va narxlar"`, and `"Mahsulotlar va narxlar"`
- **Tenant Panel Variant CRUD:** `POST /api/panel/tenant/products/<id>/variants/` and `PATCH`/`DELETE .../variants/<variant_id>/` with `AuditLog`, cross-tenant isolation unit test, and inline UI + 1-click preset templates in `/panel/my-products`
- **Production Demo Sandbox Guard (`DEMO_SANDBOX_MODE`):** automatically enabled when `DJANGO_DEBUG=False` to protect shared reviewer accounts (`reviewer_admin`, `demo_manager`, `demo_tenant`, `demo_analyst`) against password changes, deactivation, and creation spam (`30/30` Django tests OK)
- **Live Playwright E2E Smoke & Contract Suite (`10/10` passed):** added `frontend/e2e/smoke.mjs` (`npm --prefix frontend run test:e2e`) verifying live API health/version, zero JS/image errors, Cyrillic search, 26/26 unique store covers, strict `1→2→3` floor order, cinema/food offerings, cart persistence, bilingual/SEO, mobile `390×844` zero overflow, and live RBAC/`DEMO_SANDBOX_MODE`

### Changed
- **Smart Categories header:** `"Barchasi →"` link on the home page now hides automatically when all categories fit on a single row (`ResizeObserver`)
- **Poytaxt Cinema cover:** upgraded to a modern crimson-velvet theater photo (`20 KB` full / `6 KB` thumb WebP)

### Fixed
- **Business Lunch variant bug:** removed `"lanch"` from the drink-size (`250ml/350ml/450ml`) seed rule in `seed_demo.py` and replaced it with proper lunch variants (`Standart lanch`, `Katta lanch (+ desert)`)
- **PostgreSQL floor ordering (`2, 3, 1` → `1, 2, 3`):** added explicit `.order_by("number")` on `FloorListView`, `.order_by("order", "name_uz")` on `CategoryListView`, and frontend sort safeguard in `/map`
- **Railway `/api/health/` version (`0.0.0` → `1.22.0`):** fixed `_read_version()` fallback when Railway builds with `backend/` as root directory

## 2026-12-24 — Add 3-Angle WebP Gallery for Retro Sneaker Classic 88 (1.21.4)

### Added
- Converted and attached 3-angle 2-tier WebP gallery (`retro-sneaker`, `retro-sneaker-2`, `retro-sneaker-3`) to product `#13` (`Retro oq krossovka Classic 88`) — `15/40` products now have unique images

## 2026-12-24 — Add 3-Angle WebP Gallery for Italian Oxford Dress Shoes (1.21.3)

### Added
- Converted and attached 3-angle 2-tier WebP gallery (`passo-oxford`, `passo-oxford-2`, `passo-oxford-3`) to product `#1` (`Italiya klassik charmli tufli`) — `14/40` products now have unique images

## 2026-12-24 — Add Unique 2-Tier WebP Set for Amber Diffuser (1.21.2)

### Added
- Generated and wired `amber-diffuser` (`*.thumb.webp` & `*.full.webp`) to product `#6` (`Uy uchun diffuzor (Amber)`) — `13/40` products now have unique images; 4 parallel calls returned `HTTP 503 UNAVAILABLE`

## 2026-12-24 — Fix Static `/images/*` Paths in Tenant Panel (`resolveMediaUrl`) (1.21.1)

### Fixed
- Updated `resolveMediaUrl()` in `frontend/src/lib/panelApi.ts` so Next.js static paths (`/images/*` and `/models/*`) are returned as-is instead of prepending Django's `API_BASE_URL`, fixing broken product thumbnails in `/panel/my-products`

## 2026-12-24 — Expanded Atrium Void, Tightly Sealed 3D Guardrails & Orthogonal Escalator Routes (1.21.0)

### Fixed
- **Expanded central atrium depth** in both 2D (`FloorMapSvg.tsx`) and 3D (`MallMap3D.tsx`) from `6.24 m` (`156 px`) to `8.64 m` (`216 px`), pushing escalator pairs toward the north & south edges (`z = ±2.85`) to leave a spacious open sunlit atrium void (~`3.4 m` wide) down the center
- **Sealed 3D glass guardrails tightly** (`gapHalf = 1.24`, zero fall gap beside escalator outer handrails) and removed protruding floating landing bridges now that escalators plug flush into the solid floor slabs
- **Fixed diagonal escalator route crossing** in both 2D and 3D: routes from the escalator now re-run cleanly along the corridor perimeter (`e-bot` on Floor 2 East, `w-top` on Floor 3 West) with zero diagonal line crossing the open atrium

## 2026-12-24 — Span 2D & 3D Escalators Flush Edge-to-Edge Against Atrium Slabs (1.20.4)

### Fixed
- Extended 3D escalator run in `MallMap3D.tsx` from `7.8 m` to `10.8 m` (gentle `23°` mall slope, `24` steps) with `1.56 m` brushed-steel landing plates reaching `±6.72 m` (`atriumW / 2`) so both ends sit flush against the solid floor slabs with zero gap or cliff
- Extended 2D atrium escalators in `FloorMapSvg.tsx` full-width (`x = 312..648`, `336 px`) with brushed landing plates on both ends touching the atrium edges flush

## 2026-12-24 — Align 2D Floor Map Escalators & Route Landings with 3D (1.20.3)

### Fixed
- Updated `FloorMapSvg.tsx` (without modifying `MallMap3D.tsx` or `floorMapData.ts`) so the 2D atrium displays the exact twin UP+DOWN escalator pairs (`1↔2` south bank, `2↔3` north bank) with emerald/amber direction markers and floor-specific landing bridges matching 3D
- Snapped 2D escalator route starting points on Floors 2 & 3 directly to the real open 3D landing bridges (`East` on Floor 2, `West` on Floor 3) so route lines never cut across the atrium void

## 2026-12-24 — Fix White Gap Above Promo Card Images & Equal Card Heights (1.20.2)

### Fixed
- Pinned the top accent stripe absolutely (`absolute inset-x-0 top-0 z-10 h-1`) in `PromoCard.tsx` so Flexbox `justify-between` no longer creates a white gap between the frame and photo when sibling descriptions wrap to different line counts
- Added `h-full` to `PromoCard.tsx` and `StoreCard.tsx` so every card row aligns evenly

## 2026-12-24 — Replace Cormorant Serif with Clean Jost Sans & Fix `M01` Date Locale Bug (1.20.1)

### Fixed
- Replaced `Cormorant Garamond` globally with clean, easy-to-read `Jost` sans-serif (`layout.tsx`, `globals.css`, `PromoCard.tsx`) so headings and promo titles are crisp and comfortable to read
- Fixed Uzbek short date formatting (`M01 2 gacha` → `2-yan gacha`) using explicit UZ/RU month abbreviations in `frontend/src/lib/i18n.ts`

## 2026-12-24 — Tasteful Luxury Motion System, Scroll-Reveal, Ken Burns Hero & Cart Pop (1.20.0)

### Added
- **GPU-only luxury motion system** (`frontend/src/app/globals.css`): subtle radial ambient depth glow, 18s slow Ken Burns hero zoom (`animate-ken-burns`), staggered hero text & search entrance (`animate-hero-rise`), header cart-pop micro-interaction (`animate-cart-pop`), and full `prefers-reduced-motion` accessibility override
- **Zero-dependency `<Reveal>` scroll-reveal component** (`frontend/src/components/Reveal.tsx`) using `IntersectionObserver` applied with staggered timing across Categories, Spotlight Promotions band, Promo cards, and Featured Stores on the homepage
- Cart badge bounce feedback in `SiteHeader.tsx` whenever items are added to cart

## 2026-12-24 — 3 More Unique 2-Tier WebP Product Image Sets (1.19.1)

### Added
- Generated and wired `passo-loafer` (`15 KB` / `94 KB`), `passo-chelsea-boot` (`12 KB` / `68 KB`), and `matcha-latte` (`18 KB` / `90 KB`) to products `#2`, `#11`, and `#34`
- Stopped subsequent image batch cleanly after `gemini-nano-banana-3` returned `HTTP 503 UNAVAILABLE` capacity errors

## 2026-12-24 — Hero Live Search Dropdown, Spotlight Promo Band, 1-Click Telegram Link & 4 Unique WebP Sets (1.19.0)

### Added
- **Hero Live Search Dropdown** (`frontend/src/components/HeroSearch.tsx`): debounced 250ms autocomplete grouping **Do'konlar**, **Mahsulotlar** (with WebP thumbs & prices), and **Aksiyalar**, text highlighting, empty-state suggestions, keyboard navigation (`↑`/`↓`/`Enter`/`Esc`), and non-clipping hero container (`overflow-visible`)
- **Spotlight Promotions UI/UX & Background Rhythm** (`PromoCard.tsx`, `page.tsx`): elevated champagne band (`#F2EBE0`) with subtle radial glow behind `Amaldagi aksiyalar`, high-contrast crimson-terracotta discount badge (`#B43E2B`), urgency countdown pill (`N kun qoldi`), luxury top accent stripe, hover lift, and `Aksiyani ko'rish →` CTA button
- **1-Click Verified Telegram Account Linking & Unlinking** (`TelegramLinkToken` via `accounts.0003_telegramlinktoken`, `POST /api/auth/telegram/link-token/`, `DELETE /api/auth/telegram/unlink/`, bot `/start link_<token>` handler, and `/panel/settings` card replacing manual numeric ID entry)
- **4 new unique 2-tier WebP image sets** (`sportline-sneakers`, `silk-road-coffee`, `silk-blouse`, `almond-croissant` — `*.thumb.webp` 9–25 KB + `*.full.webp` 53–119 KB) wired to *SportLine* promo banner and matching products

## 2026-12-24 — 2-Tier WebP Images, Role-Gated Bot Menu, Demo Bot Payments & Performance Headers (1.18.0)

### Added
- **2-tier WebP optimization** (`frontend/public/images/*.thumb.webp` 640px `q=76` for lists/cards + `*.full.webp` 1400px `q=86` for Hero, Store Detail, and Product Detail; `frontend/src/lib/media.ts`), cutting list image payload from `6.42 MB` → `0.23 MB` (~28× smaller)
- **Role-gated Telegram bot access** (`UserProfile.telegram_id` via `accounts.0002_userprofile_telegram_id`, `/api/auth/me/`, `/api/auth/profile/`, and optional `Telegram ID` input in `/panel/settings`): `/ijarachi` & `/staff` return live status only for linked `tenant`, `content_manager`, and `analyst` accounts
- **Clean 3-row visitor bot keyboard** (`Do'konlar`, `Mahsulotlar`, `Aksiyalar`, `Buyurtmam`, `Manzil`, `Til: UZ`) removing `Ijarachi rejimi` from public buttons
- **Click / Payme (Demo) payment buttons inside Telegram bot** (`paydemo:<code>:<provider>` callback + HTTPS link to `/pay/[code]` when public URL is configured)
- **Performance headers:** Django `GZipMiddleware` (`backend/config/settings.py`) and Next.js immutable `Cache-Control` headers for `/images/*` and `/models/*` (`frontend/next.config.ts`)

## 2026-12-24 — In-Chat Telegram Ordering, Card Variant Chips & Demo Auto-Refund on Cancel (1.17.0)

### Added
- **In-chat Telegram ordering** (`backend/apps/bot/services.py` & `handlers.py`): clicking `Botda buyurtma / bron qilish` on any product card lets the customer choose a variant (`S/M/L/XL`, `39–43`, `Small/Medium/Large`, etc.), enter their phone number, and immediately creates a real `Order` (`PX-XXXXX`) with atomic stock deduction
- **Inline variant selector chips** directly on `/products` cards (`frontend/src/app/products/page.tsx`) updating live price and adding the exact chosen size/volume to cart
- **Demo auto-refund logic** (`0008_alter_order_payment_status_alter_order_status_and_more.py` + `PanelOrderStatusView`): rejecting/cancelling a `paid_demo` order automatically restores inventory, marks `Order.payment_status = "refunded_demo"`, and updates `PaymentTransaction.status = "refunded"`
- Clear **`Rad etish va pul qaytarish (Demo)`** button and **`Pul qaytarildi (Demo)`** badge on `/panel/orders` and `/orders/track`, plus chosen variant labels displayed on every order item

## 2026-12-24 — Product Variants, Atomic Stock (`stock_qty`), `/products/[id]`, Demo Click/Payme & Bot Cards (1.16.0)

### Added
- `Product.stock_qty`, `ProductVariant` (sizes `39–43`, `S/M/L/XL`, `Small/Medium/Large`, `30ml/50ml/100ml`, `128/256/512 GB` with per-variant price & stock), and `PaymentTransaction` (`0007_orderitem_variant_label_ru_and_more.py`)
- Collision-safe random `PX-XXXXX` order code generator (`secrets.randbelow`)
- `GET /api/products/<id>/` (`ProductDetailView`) with `variants` and `related_products`
- `POST /api/payments/demo/` sandbox gateway (`confirm` / `fail` / `cancel`) paired with `/pay/[code]` Click & Payme Demo checkout screen
- Dedicated `/products/[id]` detail page with variant picker, live stock display, `− 1 +` quantity selector, favorites, map & 3D boutique links, and related items
- Inline `− N +` cart stepper right on `/products` cards (plus clickable links from `/stores/[slug]` and `/mini`)
- Live `stock_qty` `− N +` inventory control inside `/panel/my-products` and **`Buyurtmalar (N)`** sidebar badge (`new_orders`)
- Telegram bot individual product buttons (`prod:<id>`) displaying rich card with price, stock count, description, variants, and direct product link
- First 3 unique generated product photos (`tashkent-plov.jpg`, `truffle-pasta.jpg`, `cashmere-coat.jpg`) attached via `ProductImage`

### Fixed
- Atomic `select_for_update()` stock deduction during checkout prevents overselling, and cancelling/expiring an order automatically restores inventory

## 2026-12-20 — Phase 3 Step 3: Cart, Guest Checkout, `#PX-XXXX` Order Tracking & `/panel/orders` (1.15.0)

### Added
- `Order` and `OrderItem` Django models (`0006_order_orderitem.py`) with `generate_order_code()` (`PX-1001`, `PX-1002`, ...) and 24-hour pickup reservation expiration
- Public rate-limited `POST /api/orders/` (`15/hour`): **server-side live stock & price calculation** and **automatic multi-store cart splitting** so each tenant receives only their own order
- Public `GET /api/orders/track/?code=PX-XXXX` lookup endpoint
- Protected `/api/panel/orders/` & `/api/panel/orders/<id>/status/` APIs scoped by role (`tenant` sees only their own store; `superadmin`/`content_manager` see all) with `AuditLog` tracking
- Telegram bot order tracking: `/start order_PX-XXXX` deep-link and direct chat lookup by typing `#PX-1001` or `PX-1001`
- Frontend persistent `localStorage` cart (`frontend/src/lib/cart.ts`), header cart badge (`SiteHeader.tsx`), **`Savatga`** button on `/products`, Guest Checkout page (`/cart`) with Pickup / Delivery & Click/Payme Demo options, Order Tracking page (`/orders/track`), and **`/panel/orders`** fulfillment dashboard for tenants & admins

## 2026-12-20 — Phase 2 Step 2: Events, Feedback Form, Telegram Mini App & Store Detail Images (1.14.0)

### Added
- `Event` and `Feedback` Django models (`0005_event_feedback.py`), `GET /api/events/` (upcoming/active), and rate-limited `POST /api/feedback/` (`10/hour`)
- Seeded 4 realistic bilingual mall events in `seed_demo` (live music, kids workshop, fashion show, holiday market)
- Dedicated `/events` calendar page (`frontend/src/app/events/page.tsx`) and **`Tadbirlar` / `События`** link in `SiteHeader.tsx`
- Validated public `FeedbackForm.tsx` embedded inside `/about`
- Mobile-first Telegram Mini App shell `/mini` (`frontend/src/app/mini/page.tsx`) ready for HTTPS `WebApp` launch

### Fixed
- Added editorial cover image and dark gradient scrim to the Store Detail hero card (`/stores/[slug]`) plus category-image fallback on product cards so no store page looks empty

## 2026-12-20 — Phase 2 Step 1: Full `/products` Catalog, Favorites (`♡`) & Telegram Bot Products (1.13.0)

### Added
- `GET /api/products/` endpoint (`ProductListView` + `ProductCatalogSerializer`) with UZ/RU Cyrillic-to-Latin search, `category`, `floor`, `store`, `in_stock`, `min_price`, `max_price`, and `sort` (`name`, `price_asc`, `price_desc`)
- Dedicated `/products` catalog page (`frontend/src/app/products/page.tsx`) with search, category/floor filters, `Faqat mavjud` toggle, price sorting, and persistent `localStorage` **`Sevimlilar (♡)`** filter (`frontend/src/lib/favorites.ts`)
- Added **`Mahsulotlar` / `Товары`** link in `SiteHeader.tsx`
- Telegram bot product browsing (`backend/apps/bot/services.py` & `handlers.py`):
  - **`Mahsulotlar (N)`** inline button under every store card showing prices (`so'm`), stock status, and descriptions
  - Direct product search fallback (e.g., `lofer`, `kruassan`, `круассан`, `quloqchin`) displaying matching items with store name, floor, and price

## 2026-12-20 — Luxury Editorial Images, Video-Ready Hero & 40 Enriched Products (1.12.0)

### Added
- Generated 7 cohesive Poytaxt-palette luxury editorial images in `frontend/public/images/`:
  - `hero-mall.jpg` (3-floor sunlit atrium matching our 3D mall architecture, ready as `poster` for a future looping hero video)
  - `cat-fashion.jpg`, `cat-footwear.jpg`, `cat-perfume.jpg`, `cat-accessories.jpg`, `cat-food.jpg`, `cat-services.jpg`
- Shared image resolver `frontend/src/lib/media.ts` (`HERO_IMAGE`, `getCategoryImage(categorySlug)`)
- Exposed `category_slug` on `StoreSummarySerializer` (Django) and `StoreSummary` (TypeScript) so promo cards dynamically match their store category photo
- Expanded `seed_demo` product catalog from 10 → **40 realistic UZ/RU products** with descriptions across all 6 categories and 3 floors

### Changed
- Upgraded `HomePage` Hero section (`frontend/src/app/page.tsx`) with full-bleed luxury atrium background and high-contrast gradient scrim
- Upgraded `StoreCard.tsx` and `PromoCard.tsx` with edge-to-edge editorial photography, subtle hover zoom, and clean overlay badges

## 2026-12-19 — Automatic Sliding Entrance Doors, Eye-Level FPV Entry & Fountain Spacing (1.11.0)

### Added
- Real **automatic sliding double glass entrance doors** (`leftDoor`, `rightDoor` with dark header frame & copper pull handles) under the main canopy in `mallExterior3d.ts`, opening smoothly as the FPV drone approaches
- Raised the upper central curtain wall and mullions cleanly above the `3.25 m` doorway opening so the entrance is 100% unobstructed

### Fixed
- Rebuilt the FPV drone flight curve (`26s`, `MallMap3D.tsx`) with collinear eye-level (`y = 1.75 m`) entry points straight through the open sliding doors under the `3.55 m` canopy, eliminating the high canopy collision
- Refined the Floor 1 → Escalator `1→2` → Floor 2 → Escalator `2→3` → Floor 3 → spiraling atrium dive path
- Shifted the blue fountain (`z + 6.45`) and trimmed the left planter bed so the wooden bench never overlaps the fountain basin

## 2026-12-19 — Single-Take 24s FPV Drone Tour Through Entrance, Escalators & Atrium Dive (1.10.0)

### Changed
- Upgraded `Dron uchishi` in exterior `3 qavat` mode (`MallMap3D.tsx`) to a **24-second single-take FPV cinema shot** with synchronized position & `lookAt` `CatmullRomCurve3` tracks:
  1. Hero 3-floor `POYTAXT MALL` exterior reveal → main canopy & glass entrance entry
  2. Floor 1 sweep → climbs straight up the `1→2` `UP` escalator (`z = +2.15`)
  3. Floor 2 East landing pivot → climbs straight up the `2→3` `UP` escalator (`z = -0.95`)
  4. Floor 3 overlook → vertical dive straight down the open central atrium shaft back to Floor 1
- Updated `Video yozish` duration automatically to `24s` (`poytaxt-mall-fpv-tour-drone.webm`)

## 2026-12-19 — Cinematic Drone Flythrough & In-Browser `.webm` Video Recording (1.9.0)

### Added
- **`Dron uchishi`** (`Дрон-облёт`) smooth 16-second `CatmullRomCurve3` cinema camera loop inside `MallMap3D.tsx` (`/map-3d`):
  - Exterior mode sweeps past the entrance plaza, fountain, `POYTAXT MALL` crown sign, copper louver side facades, and across the glass atrium skylight roof
  - Interior & single-floor modes perform a graceful 360° cutaway showcase orbit overlooking the atrium, escalators, glass lifts, and boutiques
- **`Video yozish`** (`Записать видео`) button using `canvas.captureStream(30)` + `MediaRecorder` (`VP9` `.webm` at 6 Mbps) that auto-starts the 16-second drone loop, shows live elapsed seconds, and automatically downloads `poytaxt-mall-*-drone.webm` ready for sharing or AI video upscaling (Veo / Runway / Kling / Magi-2)

## 2026-12-19 — Auto-Transparent Boutique Walls & 360° Virtual Tour Mode (1.8.0)

### Added
- Sims-style **auto-transparent walls** in `BoutiqueViewer3D.tsx`: smoothly fades `Wall_Back`, `Wall_Left`, or `Wall_Right` to `0.08` opacity whenever the orbiting camera swings behind it so the interior is never blocked
- New **`360° tur`** (`360° тур`) camera preset placing the camera at eye level inside the center of the boutique for natural drag-to-look virtual tour exploration across all 26 stores

## 2026-12-19 — Snap 3D Escalator Route Start & Unobstructed Boutique Interior Camera (1.7.1)

### Fixed
- Snapped the 3D Dijkstra route tube start point in `MallMap3D.tsx` directly to the actual open 3D escalator exit landing on Floors 1, 2, and 3 (`escPairCenterZ[2]` West on Floor 3, `escPairCenterZ[1]` East on Floor 2, bottom West on Floor 1)
- Moved the `Ichkari` camera preset in `BoutiqueViewer3D.tsx` cleanly inside the open center doorway (`center.x`, `z = center.z + size.z * 0.28`) so side walls no longer block the view

## 2026-12-19 — Architectural POYTAXT Exterior Facade, Skylight Roof & Landscaped Plaza (1.7.0)

### Added
- Dedicated exterior architecture module (`frontend/src/lib/mallExterior3d.ts`) inspired by the user's reference concept, adapted to Poytaxt's warm ivory / navy / copper palette:
  - Grand central curtain wall with dark steel mullions, flanking vertical copper louver fins, and illuminated `POYTAXT MALL` crown fascia sign
  - Cantilevered entrance canopy with warm soffit lighting
  - Continuous glass atrium skylight roof with steel grid mullions + wing rooftop solar/HVAC units
  - Landscaped entrance plaza with paved walkway, 2 planter beds (stylized trees, shrubs, wooden benches), blue circular fountain, outdoor cafe table + stools, and 4 warm bollard lamps
- Added `Tashqi ko'rinish` / `Ichkarini ko'rish` toggle button inside `MallMap3D.tsx` when viewing `3 qavat` (default ON so `/map-3d` opens with the hero building reveal, while one click switches cleanly to the open cutaway interior)

## 2026-12-19 — Twin UP + DOWN Paired Atrium Escalators with Direction Indicators (1.6.4)

### Changed
- Upgraded both atrium escalator banks in `MallMap3D.tsx` to full **UP + DOWN pairs** (4 escalators total):
  - Pair 1 (`1 ↔ 2`, south bank `z = +1.55`, West ↔ East): UP (`+2.15`) & DOWN (`+0.95`)
  - Pair 2 (`2 ↔ 3`, north bank `z = -1.55`, East ↔ West): UP (`-0.95`) & DOWN (`-2.15`)
- Widened landing bridges (`2.65 m`) and balustrade openings (`gapHalf = 1.38 m`) to accommodate each full UP+DOWN pair cleanly
- Added subtle green (UP) and amber-copper (DOWN) directional indicator bars on each escalator landing plate

## 2026-12-19 — Parallel Non-Overlapping Atrium Escalators with Flush Landing Bridges (1.6.3)

### Fixed
- Separated Floor 1→2 (`z = +1.45`, West → East) and Floor 2→3 (`z = -1.45`, East → West) escalators into **two parallel atrium lanes** (`~2.9 m` apart) so they never collide or share the same landing spot
- Adjusted escalator geometry to realistic ~30.5° mall slope (`run = 7.8 m`, `18` steps)
- Built explicit balustrade gaps and flush horizontal landing bridges for both the **1→2 exit** and **2→3 entry** on Floor 2 East, and the **2→3 exit** on Floor 3 West

## 2026-12-19 — Open Central Atrium Void, Escalator Exit Bridges & Closer 3D Zoom (1.6.2)

### Fixed
- Replaced solid slab on floors 2 and 3 in `MallMap3D.tsx` with 4 perimeter slab strips creating a **true open central atrium void** you can look straight down through across all 3 floors
- Added glass + copper balustrades around all 4 sides of the atrium with an **explicit open exit gap** and connecting **landing bridge deck** linking each escalator top cleanly to the upper floor corridor
- Unlocked close-up inspection by lowering `OrbitControls.minDistance` from `8` → `1.5` (with `camera.near = 0.15` and `maxDistance = 85`)

## 2026-12-19 — Fullscreen 3D Views, Inward-Facing Lift Doors, Flush Signs & Escalator Alignment (1.6.1)

### Added
- Native fullscreen toggle (`To'liq ekran` / `Chiqish` with CSS fallback) on both `MallMap3D.tsx` (`/map-3d`) and `BoutiqueViewer3D.tsx` (`/stores/[slug]/3d`)

### Fixed
- Rotated `Lift 1` (`+π/2`) and `Lift 2` (`-π/2`) so the twin sliding elevator doors face inward toward the central atrium instead of sideways
- Fixed floating dynamic fascia signs in `MallMap3D.tsx` by scaling `Sign_*` Y position with `(sCenter.y - minY) * sy`, placing `CHOYXONA LOFT`, `NORDIC LIVING`, etc. flush against the storefront fascia
- Aligned stepped escalators cleanly inside the south atrium lane with horizontal top/bottom landing plates so they no longer clip through the balustrade rail

## 2026-12-19 — Modular 3-Floor 3D Mall Assembly with Animated Glass Lifts & Stepped Escalators (1.6.0)

### Added
- Preloaded & cached all 6 Blender `.glb` category templates once inside `MallMap3D.tsx`, cloning them into every store slot across all 3 floors (`A-01..A-12`, `B-01..B-08`, `C-01..C-06`) oriented inward toward the atrium corridor
- Dynamic fascia `CanvasTexture` signage per zone when reusing a category template in the full building view
- Panoramic glass elevator shafts (`Lift 1`, `Lift 2`) with steel corner mullions, floor collar frames, hoist cables, warm-lit cabins smoothly animating between floors 1–3, and top badge labels
- Detailed stepped escalators linking floors along the south atrium edge with brushed steel trusses, individual steps, glass balustrades, dark handrails, and warm LED trim
- Clean cutaway focus mode hiding upper floors above `activeFloor` plus atrium balustrade rails

## 2026-12-19 — Enable 3D Boutiques for All 26 Stores via Category Templates & Dynamic Signage (1.5.0)

### Added
- `CATEGORY_TEMPLATES` and `resolveBoutiqueModel(storeSlug, categorySlug)` in `frontend/src/lib/boutique3d.ts` mapping all 6 Django categories (`footwear`, `food`, `perfume`, `fashion`, `accessories`, `services`) to their matching Blender `.glb` interiors
- Dynamic high-DPI `CanvasTexture` storefront signage in `BoutiqueViewer3D.tsx`: flagship stores keep their original extruded Blender 3D lettering, while all other stores automatically swap the `Sign_*` mesh for a luxury plaque displaying their own live store name
- Enabled the `3D butik` button and `/stores/[slug]/3d` route across all 26 stores

## 2026-12-19 — Complete All 6 Category 3D Templates: Maison Lune & TechPoint (1.4.0)

### Added
- Headless Blender 5.3 script (`scripts/build_maison_lune_accessories.py`) generating **Maison Lune** (`Sumka va aksessuar`, `6.2 × 4.2 × 3.2 m`) with ivory travertine floor, espresso fascia + champagne brass trim + 3D `MAISON LUNE` sign, 3 handbag gallery bays with structured leather bags, central glass-topped jewelry vitrine, checkout desk, velvet stool, mirror, drop pendants, and vase (`maison-lune-accessories.glb`, 699.3 KB)
- Headless Blender 5.3 script (`scripts/build_techpoint_store.py`) generating **TechPoint** (`Xizmatlar va texnika`, `6.8 × 4.4 × 3.2 m`) with matte concrete floor, graphite fascia + cyan LED strip + 3D `TECHPOINT` sign, backlit slate accessory wall with product boxes, laptop & smartphone demo tables, service desk with monitor, linear suspended LED bars, and sleek planter (`techpoint-store.glb`, 427.2 KB)
- Registered `maison-lune` and `techpoint` in `frontend/src/lib/boutique3d.ts` — completing all 6 mall category 3D templates

## 2026-12-19 — Blender 3D Perfumery & Fashion Boutiques: Nota & Atelier Nur (1.3.0)

### Added
- Headless Blender 5.3 script (`scripts/build_nota_perfumery.py`) generating the **Nota** luxury perfumery (`6.2 × 4.2 × 3.2 m`) with blush marble floor, plum fascia + brushed gold trim + 3D `NOTA` signage, 3 backlit fragrance bays with amber/rose/emerald/noir flacons, round marble testing island, dusty-rose velvet pouf, checkout desk, tall gold mirror, 3 halo pendant rings, and white orchid (`nota-perfumery.glb`, 882.9 KB)
- Headless Blender 5.3 script (`scripts/build_atelier_nur_boutique.py`) generating the **Atelier Nur** fashion boutique (`6.8 × 4.4 × 3.2 m`) with light oak floor, linen walls, charcoal fascia + champagne brass trim + 3D `ATELIER NUR` signage, 2 brass garment racks with hanging garments, folded knitwear display table, fitting room curtain, checkout counter, ottoman, full-length mirror, track spotlights, and olive tree (`atelier-nur-boutique.glb`, 451.2 KB)
- Registered `nota` and `atelier-nur` in `frontend/src/lib/boutique3d.ts` (enables `/stores/nota/3d` and `/stores/atelier-nur/3d` + `3D butik` buttons)

## 2026-12-19 — Blender 3D Cafe Model: Silk Road Coffee (1.2.0)

### Added
- Headless Blender 5.3 script (`scripts/build_silk_road_coffee.py`) generating the Silk Road Coffee specialty cafe (`6.8 × 4.6 × 3.2 m`) with terrazzo floor, walnut back slats, forest-green fascia + brass trim + 3D `SILK ROAD` signage, glass flanking panels, marble-top espresso bar, espresso machine & grinder, glass pastry display case with croissants/tarts, menu boards, 2 bistro table & chair sets with cups, 3 warm globe pendant lamps, and 2 potted indoor plants
- Editable Blender file `assets/blender/silk_road_coffee.blend` and optimized `frontend/public/models/silk-road-coffee.glb` (819.0 KB)
- Registered `silk-road-coffee` in `frontend/src/lib/boutique3d.ts` (automatically enables `/stores/silk-road-coffee/3d` and the `3D butik` button)

## 2026-12-19 — Individual Blender 3D Boutique Viewer: Passo (1.1.0)

### Added
- Headless Blender 5.3 script (`scripts/build_passo_boutique.py`) generating the detailed Passo Italian footwear boutique (`6.6 × 4.2 × 3.2 m`) with travertine floor, plaster walls, navy fascia with copper trim & 3D `PASSO` lettering, glass flanking panels, oak shelves with 12 shoe pairs, center plinth with 2 hero pairs, checkout counter + tablet, velvet bench, mirror, 3 brass pendant lamps, and olive plant
- Editable Blender source file `assets/blender/passo_boutique.blend` and optimized glTF binary `frontend/public/models/passo-boutique.glb` (952.9 KB)
- Reusable Three.js GLTF viewer (`frontend/src/components/BoutiqueViewer3D.tsx`) with sunlit architectural lighting, warm interior pendant lights, auto-framing via `Box3`, camera presets (`Tashqi ko'rinish` / `Ichkari` / `Yuqoridan`), reset button, loading progress, and proper disposal
- Shared model registry (`frontend/src/lib/boutique3d.ts`), dedicated `/stores/[slug]/3d` route, and `"3D butik"` button on `/stores/passo`

## 2026-12-19 — Interactive 3D 3-floor Mall Visualization (1.0.0)

### Added
- Three.js interactive 3D mall map (`frontend/src/components/MallMap3D.tsx`) reusing the exact 1:1 coordinates of all 3 floors (26 live Django stores)
- Dedicated `/map-3d` page with `3 qavat` (full building) and `1/2/3-qavat` cutaway focus views, 360° orbit/zoom controls, camera reset, and synced store panel
- 3D architectural elements: open central atrium skylight, continuous Lift 1 / Lift 2 glass shafts across all 3 floors, angled escalators, entrance awning, active promo glow dots, and 3D Dijkstra route tube
- Seamless `2D xarita ↔ 3D ko'rinish` toggle buttons between `/map` and `/map-3d`

## 2026-12-19 — Enforce lining numerals globally across Cormorant Garamond headings (0.10.2)

### Fixed
- Added `font-variant-numeric: lining-nums tabular-nums;` to `.font-display` in `globals.css`, fixing old-style hanging numerals in every heading across the entire site (`So'rovlarim (1)`, `Mahsulotlarim (2)`, `Do'konlar (26)`, `Aksiyalar (9)`, `Optika 20/20`)

## 2026-12-19 — Polish lining numerals, "Boshqa" deactivation reason & Admin label (0.10.1)

### Changed
- Switched product prices (`740 000 so'm`) and dashboard/analytics KPI numbers from serif hanging numerals to clean `Jost` lining numerals (`tabular-nums`)
- Added `Boshqa / Другое` chip in the store deactivation modal; custom text input now appears cleanly only when `Boshqa` is selected
- Simplified user-facing role label `Superadmin` → `Admin` (`Суперадмин` → `Админ`) across `/panel`

## 2026-12-19 — Stage 10: Tenant inbox badges, dedicated My Products, descriptions & Cancel buttons (0.10.0)

### Added
- `Product.description_uz` / `description_ru` displayed in Store Detail and editable via Tenant moderation requests
- Email-style unread inbox tracking (`ModerationRequest.seen_by_tenant` + `POST /api/panel/tenant/requests/<id>/mark-seen/`) decrementing the sidebar badge 1-by-1 as each reviewed request is opened
- Live pending moderation badge on Manager/Superadmin sidebar
- Dedicated Tenant sidebar pages: `/panel/my-products` (with instant 1-click `Mavjud / Tugagan` stock toggle via `PATCH /api/panel/tenant/products/<id>/`) and `/panel/my-requests`
- `Bekor qilish (Cancel)` buttons on Users, Promos, and Products forms + `autoComplete="new-password"` to prevent browser autofill
- Post-MVP `v1.x` roadmap recorded in `docs/STAGES.md` (3D visualization, virtual boutique, 360° sphere, drone & showcase videos)
- 1 new automated test covering unread inbox decrement and tenant stock toggle (total: 23 passing backend tests)

## 2026-12-19 — Stage 9: Standalone /panel shell, profile settings, moderation UX, store reason & WebP uploads (0.9.0)

### Added
- Standalone `/panel` App Shell (`AppFrame.tsx`, `PanelShell.tsx`) without public header/footer, plus bottom profile popover menu (`Sozlamalar`, `Saytni ko'rish`, `Chiqish`)
- `/panel/settings` page backed by `PATCH /api/auth/profile/` and `POST /api/auth/change-password/` (UZ / RU)
- Mandatory store deactivation reason modal (`Store.deactivation_reason` + `AuditLog`) when disabling a store
- `Pillow` WebP image pipeline (`POST /api/panel/uploads/product-image/`, max 5 MB, EXIF strip, <=1200px WebP `q=82`), up to 3 images per product in Tenant Cabinet & Store Detail showcase
- 1 new comprehensive test covering deactivation reason enforcement, profile/password API, and WebP conversion (total: 22 passing backend tests)

### Changed
- Renamed public header link `Bosh` → `Asosiy` and removed `Kabinet` link from public footer
- Upgraded `/panel/moderation` cards to clean 14–16px human-readable UZ/RU cards with image previews (replacing raw JSON key dumps)

## 2026-12-19 — Stage 8: Products showcase, Superadmin user creation, UZ/RU panel & /dev-console/ (0.8.0)

### Added
- `Product` model (`store`, `name_uz`, `name_ru`, `price_uzs`, `in_stock`, `is_active`), 10 seeded demo products, and public showcase on `/stores/[slug]`
- Tenant product submission (`product_request`) in `/panel/my-store` with automatic live `Product` creation upon Manager/Superadmin moderation approval
- Superadmin user creation (`POST /api/panel/users/`) and active-status toggling (`PATCH /api/panel/users/<id>/`) with self-deactivation guard + UI form in `/panel/users`
- Bilingual `UZ / RU` support across the `/panel` sidebar, login, users, and tenant cabinet

### Changed
- Renamed Django technical back-office URL from `/admin/` to `/dev-console/` ("Poytaxt Dev Console", kept in English for developers)

## 2026-12-19 — Stage 7: Modern Next.js /panel UI for 4 roles (0.7.0)

### Added
- Branded Next.js `/panel` workspace with role-based sidebar (`PanelShell`) matching the Poytaxt design system
- `/panel/login` with 1-click demo login buttons for all 4 TZ roles (Superadmin, Kontent-menejer, Ijarachi, Analitik)
- `/panel/analytics` visual dashboard: 1d/7d/30d period tabs, KPI strip, daily bar chart, Web vs Bot breakdown, top stores & top searches bars, and CSV download
- `/panel/moderation` queue with 1-click Approve/Reject + review note (auto-applies store/promo updates) and Audit Log table
- `/panel/my-store` dedicated Tenant Cabinet for store updates, promo requests, and live moderation status history
- `/panel/stores`, `/panel/promos`, and Superadmin-only `/panel/users` pages

## 2026-12-19 — Stage 6: Backend RBAC, Role Panel API & django-unfold (0.6.0)

### Added
- `apps.accounts` Django app with `UserProfile` (`superadmin`, `content_manager`, `tenant`, `analyst`) and store assignment for tenants
- Token Auth & RBAC endpoints: `/api/auth/login/` (rate-limited `10/min`), `/api/auth/me/`, `/api/auth/logout/`, `/api/panel/overview/`, `/api/panel/stores/`, `/api/panel/promos/`, `/api/panel/moderation/`, `/api/panel/moderation/<id>/review/`, `/api/panel/audit/`, `/api/panel/users/`, `/api/panel/tenant/store/`, `/api/panel/tenant/requests/`
- `GET /api/analytics/summary/?days=1|7|30` (with `by_source` and `daily_counts`) and `GET /api/analytics/export/` CSV export for both `superadmin` and `analyst`
- `django-unfold` modern Tailwind admin UI for `/admin/`
- Local dev command `python manage.py seed_demo_panel` creating 4 demo role accounts + sample analytics & moderation data
- 3 new comprehensive RBAC & workflow tests (total: 20 passing backend tests)

## 2026-12-19 — Stage 5: Analytics, security checklist & deploy guide (0.5.0)

### Added
- `apps.analytics` Django app with `AnalyticsEvent` model, read-only Django Admin view, public rate-limited `POST /api/analytics/events/`, and admin-only `GET /api/analytics/summary/`
- Non-blocking frontend `trackEvent()` helper wired to store detail views and phone contact clicks
- Production deployment & rollback guide in `docs/DEPLOY.md` (Vercel + Railway + Neon)
- 2 new automated tests for analytics endpoints and admin permission check (total: 17 passing backend tests)

## 2026-12-19 — Concierge-style Telegram bot responses (0.4.1)

### Changed
- Single-match search replies now confirm the exact match count and show the store's active promotion only when one exists
- Multi-match search replies now explain each store (floor in words like `1-qavat`, short specialization snippet, and active promo badge only if active)
- Empty search replies now politely note the item was not found and offer category buttons to browse other sections

## 2026-12-19 — Stage 4: Telegram bot (aiogram 3) (0.4.0)

### Added
- `aiogram 3` Telegram bot app in `backend/apps/bot/` sharing Django ORM and Uzbek/Russian Cyrillic-to-Latin search
- Visitor bot features (`handlers.py`): UZ/RU language switcher, free-text search, category browsing, active promotions, address/hours info, and "Xaritada ko'rish" URL button linking to `/map?floor=...&store=...`
- Tenant mode (`/ijarachi` & `/update store-slug | text`) creating `ModerationRequest (pending)` entries in Django Admin
- Management command `python manage.py run_bot` (reads `TELEGRAM_BOT_TOKEN` from `.env`)
- 4 new automated unit tests in `apps/bot/tests.py` (total: 13 passing backend tests)

## 2026-12-19 — Hide internal zone codes & add QR demo page (0.3.4)

### Added
- `/qr` stakeholder demo page (`frontend/src/app/qr/page.tsx`) generating real offline scannable QR codes (`qrcode`) for entrances, lifts, and escalators with 1-click "Sinab ko'rish" links
- Links to `/qr` from the `/map` page and site footer

### Changed
- Removed internal technical zone codes (`A-01`, `B-03`, `C-02`) from visitor-facing UI (SVG map boxes, quick-jump chips, store/promo cards, store detail, and map panel); codes remain in URLs, DB, and Django Admin

## 2026-12-19 — Wrapped quick-jump chips & QR-ready start point selector (0.3.3)

### Added
- Start-point selector (`Eng yaqin`, `Lift 1`, `Lift 2`, `Eskalator`, `Asosiy kirish`) in the `/map` side panel with QR URL support (`?from=lift-e`, `?from=lift-w`, `?from=escalator`)
- Route distance badge now shows which exact start point is used

### Changed
- Quick-jump store chips on `/map` now wrap neatly onto multiple rows (`flex-wrap`) so every store is visible without horizontal scrolling

## 2026-12-19 — Realistic mall floor architecture & multi-start routing (0.3.2)

### Changed
- Upgraded SVG canvas to `960×640` with an empty sunlit open Central Atrium (glass-roof hint lines, no lifts or WC inside)
- Placed **Lift 1** (West wing), **Lift 2** (East wing), **Escalator** (atrium edge), and **WC** (NW & NE service niches) in realistic mall positions across all 3 floors
- Upgraded Dijkstra routing on floors 2 & 3 to automatically compute the shortest path from the **nearest** of Lift 1, Lift 2, or Escalator

## 2026-12-19 — Expand pilot mall to 3 floors (0.3.1)

### Added
- 2nd floor (`B-01`..`B-08`, 8 boutique stores) and 3rd floor (`C-01`..`C-06`, 6 food & entertainment venues) in `seed_demo` (total: 3 floors, 26 stores, 8 active promos + 1 expired)
- Dedicated SVG layouts and Dijkstra routing graphs for floors 1, 2, and 3 (floors 2 & 3 route from Lift / Escalator)
- Uniform floor selector tabs (`1-qavat`, `2-qavat`, `3-qavat`) on `/map` and floor filter chips on `/stores`

## 2026-12-19 — Stage 3: Interactive SVG floor map & routing (0.3.0)

### Added
- Interactive 1st-floor SVG map (`frontend/src/components/FloorMapSvg.tsx`) with 12 clickable, keyboard-accessible store zones (`A-01`..`A-12`) synced with live Django store data
- Floor landmarks: Central Atrium, Main Entrance, Lift/Escalator, and WC labels
- Docked zoom & pan controls (`+`, `-`, Reset) inside the bottom-right corner of the map frame with pointer drag when zoomed
- Dijkstra shortest-path route calculation (`frontend/src/lib/floorMapData.ts`) from Main Entrance to any selected store door with distance estimate and red pin marker
- Synced store detail side/bottom panel on `/map` with URL query support (`/map?floor=1&store=A-04`) and scrollable quick-jump store chips

## 2026-12-19 — Stage 2: Next.js public web app (0.2.0)

### Added
- Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 frontend in `frontend/`
- Design tokens combining C Minimal layout with A Klassik warm palette (`#F7F2F0`, `#1A212F`, `#95594A`, `Cormorant Garamond` + `Jost`)
- Responsive desktop top navigation and mobile bottom tab bar with persistent `UZ / RU` language switcher
- Home page (`/`): hero, working hours, immediately visible search bar, categories grid, active promotions, and featured stores
- Store Catalog (`/stores`): debounced Latin/Cyrillic/Russian search via Django API, horizontally scrollable category chips, promo filter, and map links
- Store Detail (`/stores/[slug]`): description, hours, zone, phone `tel:`, Telegram link, map CTA, and active promotions
- Promotions (`/promos`), About (`/about`), and Stage 3 bridge Map page (`/map`)
- Verified clean production build (`npm run build`: 0 errors, 8/8 routes)

## 2026-12-19 — Stage 1: Django + DRF backend core (0.1.0)

### Added
- Django 5 + DRF backend in `backend/` with CORS, DRF rate limiting, and `GET /api/health/`
- Core models: `Floor`, `Category`, `Store`, `Promotion`, `ModerationRequest`, and `AuditLog`
- Uzbek/Russian Cyrillic-to-Latin transliteration normalizer (`apps/directory/translit.py`) and unified `Store.search_text`
- Public REST API endpoints: `/api/floors/`, `/api/categories/`, `/api/stores/` (search + filters), `/api/stores/<slug>/`, `/api/promos/`
- Idempotent pilot seed command (`python manage.py seed_demo`): 1 floor, 6 categories, 12 stores, 5 active promos (+1 expired)
- Django Admin registration with moderation approve/reject actions that record `AuditLog` entries
- 9 automated unit and API tests covering transliteration, search, filters, expired promo hiding, health check, and moderation audit

<!--
Every release (end of a stage) gets one entry. The version in parentheses equals the VERSION file.
-->
