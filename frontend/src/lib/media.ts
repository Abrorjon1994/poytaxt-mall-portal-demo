export const HERO_IMAGE = "/images/hero-mall.full.webp";

export const CATEGORY_THUMBS: Record<string, string> = {
  fashion: "/images/cat-fashion.thumb.webp",
  footwear: "/images/cat-footwear.thumb.webp",
  perfume: "/images/cat-perfume.thumb.webp",
  accessories: "/images/cat-accessories.thumb.webp",
  food: "/images/cat-food.thumb.webp",
  services: "/images/cat-services.thumb.webp",
};

export const CATEGORY_FULL: Record<string, string> = {
  fashion: "/images/cat-fashion.full.webp",
  footwear: "/images/cat-footwear.full.webp",
  perfume: "/images/cat-perfume.full.webp",
  accessories: "/images/cat-accessories.full.webp",
  food: "/images/cat-food.full.webp",
  services: "/images/cat-services.full.webp",
};

/** Lightweight WebP (~13–31 KB) for catalog lists, cards, promos, and Telegram Mini App */
export function getCategoryImage(categorySlug?: string | null): string {
  const key = (categorySlug || "").toLowerCase();
  return CATEGORY_THUMBS[key] ?? "/images/hero-mall.thumb.webp";
}

/** High-resolution WebP (~58–207 KB) for dedicated Store Detail & Product Detail pages */
export function getCategoryFullImage(categorySlug?: string | null): string {
  const key = (categorySlug || "").toLowerCase();
  return CATEGORY_FULL[key] ?? HERO_IMAGE;
}

/** Dedicated 2-tier WebP cover bases for stores so cards & promos never repeat category placeholders */
export const STORE_COVER_BASES: Record<string, string> = {
  // Bespoke AI-generated boutique interiors (frontend/public/images/stores/)
  bolajon: "/images/stores/bolajon",
  "navbahor-silk": "/images/stores/navbahor-silk",
  "sartoria-men": "/images/stores/sartoria-men",
  "kids-planet": "/images/stores/kids-planet",
  sportline: "/images/stores/sportline",
  "urban-kicks": "/images/stores/urban-kicks",
  "velvet-beauty": "/images/stores/velvet-beauty",
  "optika-2020": "/images/stores/optika-2020",
  "zargar-house": "/images/stores/zargar-house",
  "caramel-watch": "/images/stores/caramel-watch",
  "book-lounge": "/images/stores/book-lounge",
  "aura-home": "/images/stores/aura-home",
  "nordic-living": "/images/stores/nordic-living",
  "sound-lab": "/images/stores/sound-lab",
  "poytaxt-cinema": "/images/stores/poytaxt-cinema",
  "wonder-play": "/images/stores/wonder-play",
  // Signature unique food-store covers (each venue's own dish, avoiding duplicate cat-food)
  "choyxona-loft": "/images/products/tashkent-plov",
  "sky-terrace": "/images/products/business-lunch",
  "pasta-bistro": "/images/products/truffle-pasta",
  "matcha-bar": "/images/products/matcha-latte",
};

/** Resolve a store's unique cover image (thumb for cards/promos, full for store detail hero) */
export function getStoreCoverImage(
  storeSlug?: string | null,
  categorySlug?: string | null,
  tier: "thumb" | "full" = "thumb",
  coverUrl?: string | null
): string {
  if (coverUrl) return toTieredImage(coverUrl, tier);
  const key = (storeSlug || "").trim().toLowerCase();
  if (key && STORE_COVER_BASES[key]) {
    return `${STORE_COVER_BASES[key]}.${tier}.webp`;
  }
  return tier === "full" ? getCategoryFullImage(categorySlug) : getCategoryImage(categorySlug);
}

/** Convert `/images/products/foo.jpg` -> `.thumb.webp` or `.full.webp` when available */
export function toTieredImage(url: string, tier: "thumb" | "full"): string {
  if (!url.startsWith("/images/")) return url;
  if (url.endsWith(".jpg") || url.endsWith(".jpeg") || url.endsWith(".png")) {
    return url.replace(/\.(jpg|jpeg|png)$/i, `.${tier}.webp`);
  }
  return url;
}

const DEMO_PRODUCT_IMAGE_BASES: Array<[string, string]> = [
  ["biznes-lanch", "business-lunch"],
  ["bodomli kruassan", "almond-croissant"],
  ["bolalar paxta sport", "kids-sport-set"],
  ["ceremonial matcha", "matcha-latte"],
  ["flat white", "silk-road-coffee"],
  ["toshkentcha palov", "tashkent-plov"],
  ["truffle alfredo", "truffle-pasta"],
  ["kashemir palto", "cashmere-coat"],
  ["ipak bluzka", "silk-blouse"],
  ["italiya klassik charmli tufli", "passo-oxford"],
  ["kundalik zamsh lofer", "passo-loafer"],
  ["qishki chelsea etik", "passo-chelsea-boot"],
  ["yugurish krossovkasi", "sportline-sneakers"],
  ["shahar uchun krossovka", "sportline-sneakers"],
  ["retro oq krossovka", "retro-sneaker"],
  ["uy uchun diffuzor", "amber-diffuser"],
  ["tuzilgan charm sumka", "leather-handbag"],
  ["smartfon pro", "smartphone-pro"],
  ["kino chiptasi", "/images/stores/poytaxt-cinema"],
  ["kino kombo", "/images/stores/poytaxt-cinema"],
  ["o'yin maydonchasi", "/images/stores/wonder-play"],
  ["ijodiy master-klass", "/images/stores/kids-planet"],
];

/** Resolve a unique static WebP for seeded demo products when no uploaded ProductImage exists */
export function getProductFallbackImage(
  productNameUz?: string | null,
  categorySlug?: string | null,
  tier: "thumb" | "full" = "thumb"
): string {
  const key = (productNameUz || "").trim().toLowerCase();
  if (key) {
    for (const [needle, base] of DEMO_PRODUCT_IMAGE_BASES) {
      if (key.includes(needle)) {
        if (base.startsWith("/")) {
          return `${base}.${tier}.webp`;
        }
        return `/images/products/${base}.${tier}.webp`;
      }
    }
  }
  return tier === "full" ? getCategoryFullImage(categorySlug) : getCategoryImage(categorySlug);
}

/** Domain-aware section title for a store's offerings (menu, cinema tickets, playground passes, or retail products) */
export function getStoreOfferingHeading(
  storeSlug: string,
  categorySlug: string,
  lang: "uz" | "ru"
): string {
  const ru = lang === "ru";
  const slug = storeSlug.toLowerCase();
  const cat = categorySlug.toLowerCase();
  if (slug === "poytaxt-cinema") {
    return ru ? "Сеансы и билеты" : "Seanslar va chiptalar";
  }
  if (slug === "wonder-play") {
    return ru ? "Тарифы и билеты" : "Tariflar va chiptalar";
  }
  if (cat === "food") {
    return ru ? "Меню и цены" : "Menyu va narxlar";
  }
  return ru ? "Товары и цены" : "Mahsulotlar va narxlar";
}
