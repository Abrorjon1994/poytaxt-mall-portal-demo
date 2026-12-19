export interface BoutiqueModelInfo {
  modelUrl: string;
  labelUz: string;
  labelRu: string;
  dimensions: string;
  fasciaColor: string;
  isCustom?: boolean;
}

/**
 * Exact Blender `.glb` models authored for the 6 flagship stores
 * (keep their original 3D extruded Blender signage untouched).
 */
export const BOUTIQUE_MODELS: Record<string, BoutiqueModelInfo> = {
  passo: {
    modelUrl: "/models/passo-boutique.glb",
    labelUz: "3D butik (Blender)",
    labelRu: "3D бутик (Blender)",
    dimensions: "6.6 × 4.2 × 3.2 m",
    fasciaColor: "#141A29",
    isCustom: true,
  },
  "silk-road-coffee": {
    modelUrl: "/models/silk-road-coffee.glb",
    labelUz: "3D kafe (Blender)",
    labelRu: "3D кафе (Blender)",
    dimensions: "6.8 × 4.6 × 3.2 m",
    fasciaColor: "#172B24",
    isCustom: true,
  },
  nota: {
    modelUrl: "/models/nota-perfumery.glb",
    labelUz: "3D parfyumeriya (Blender)",
    labelRu: "3D парфюмерия (Blender)",
    dimensions: "6.2 × 4.2 × 3.2 m",
    fasciaColor: "#291721",
    isCustom: true,
  },
  "atelier-nur": {
    modelUrl: "/models/atelier-nur-boutique.glb",
    labelUz: "3D kiyim butigi (Blender)",
    labelRu: "3D бутик одежды (Blender)",
    dimensions: "6.8 × 4.4 × 3.2 m",
    fasciaColor: "#1F2126",
    isCustom: true,
  },
  "maison-lune": {
    modelUrl: "/models/maison-lune-accessories.glb",
    labelUz: "3D sumka va aksessuarlar (Blender)",
    labelRu: "3D сумки и аксессуары (Blender)",
    dimensions: "6.2 × 4.2 × 3.2 m",
    fasciaColor: "#241712",
    isCustom: true,
  },
  techpoint: {
    modelUrl: "/models/techpoint-store.glb",
    labelUz: "3D texnika do'koni (Blender)",
    labelRu: "3D магазин техники (Blender)",
    dimensions: "6.8 × 4.4 × 3.2 m",
    fasciaColor: "#171C24",
    isCustom: true,
  },
};

/**
 * Category-slug -> reusable 3D boutique template so every single store in the mall
 * renders with an interior matching its category plus a dynamic storefront sign.
 */
export const CATEGORY_TEMPLATES: Record<string, BoutiqueModelInfo> = {
  footwear: BOUTIQUE_MODELS.passo,
  food: BOUTIQUE_MODELS["silk-road-coffee"],
  perfume: BOUTIQUE_MODELS.nota,
  fashion: BOUTIQUE_MODELS["atelier-nur"],
  accessories: BOUTIQUE_MODELS["maison-lune"],
  services: BOUTIQUE_MODELS.techpoint,
};

export function getBoutiqueModel(slug: string): BoutiqueModelInfo | null {
  return BOUTIQUE_MODELS[slug.toLowerCase()] ?? null;
}

export function resolveBoutiqueModel(
  storeSlug: string,
  categorySlug?: string | null
): BoutiqueModelInfo {
  const custom = BOUTIQUE_MODELS[storeSlug.toLowerCase()];
  if (custom) return { ...custom, isCustom: true };

  const key = (categorySlug || "").toLowerCase();
  const tpl = CATEGORY_TEMPLATES[key] ?? BOUTIQUE_MODELS["atelier-nur"];
  return { ...tpl, isCustom: false };
}
