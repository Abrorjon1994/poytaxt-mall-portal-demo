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

/** Convert `/images/products/foo.jpg` -> `.thumb.webp` or `.full.webp` when available */
export function toTieredImage(url: string, tier: "thumb" | "full"): string {
  if (!url.startsWith("/images/")) return url;
  if (url.endsWith(".jpg") || url.endsWith(".jpeg") || url.endsWith(".png")) {
    return url.replace(/\.(jpg|jpeg|png)$/i, `.${tier}.webp`);
  }
  return url;
}
