export const HERO_IMAGE = "/images/hero-mall.jpg";

export const CATEGORY_IMAGES: Record<string, string> = {
  fashion: "/images/cat-fashion.jpg",
  footwear: "/images/cat-footwear.jpg",
  perfume: "/images/cat-perfume.jpg",
  accessories: "/images/cat-accessories.jpg",
  food: "/images/cat-food.jpg",
  services: "/images/cat-services.jpg",
};

export function getCategoryImage(categorySlug?: string | null): string {
  const key = (categorySlug || "").toLowerCase();
  return CATEGORY_IMAGES[key] ?? HERO_IMAGE;
}
