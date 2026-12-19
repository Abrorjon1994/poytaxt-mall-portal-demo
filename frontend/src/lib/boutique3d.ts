export interface BoutiqueModelInfo {
  modelUrl: string;
  labelUz: string;
  labelRu: string;
  dimensions: string;
}

/**
 * Single source of truth mapping store slugs to exported Blender `.glb` models
 * stored under `frontend/public/models/`.
 */
export const BOUTIQUE_MODELS: Record<string, BoutiqueModelInfo> = {
  passo: {
    modelUrl: "/models/passo-boutique.glb",
    labelUz: "3D butik (Blender)",
    labelRu: "3D бутик (Blender)",
    dimensions: "6.6 × 4.2 × 3.2 m",
  },
  "silk-road-coffee": {
    modelUrl: "/models/silk-road-coffee.glb",
    labelUz: "3D kafe (Blender)",
    labelRu: "3D кафе (Blender)",
    dimensions: "6.8 × 4.6 × 3.2 m",
  },
  nota: {
    modelUrl: "/models/nota-perfumery.glb",
    labelUz: "3D parfyumeriya (Blender)",
    labelRu: "3D парфюмерия (Blender)",
    dimensions: "6.2 × 4.2 × 3.2 m",
  },
  "atelier-nur": {
    modelUrl: "/models/atelier-nur-boutique.glb",
    labelUz: "3D kiyim butigi (Blender)",
    labelRu: "3D бутик одежды (Blender)",
    dimensions: "6.8 × 4.4 × 3.2 m",
  },
  "maison-lune": {
    modelUrl: "/models/maison-lune-accessories.glb",
    labelUz: "3D sumka va aksessuarlar (Blender)",
    labelRu: "3D сумки и аксессуары (Blender)",
    dimensions: "6.2 × 4.2 × 3.2 m",
  },
  techpoint: {
    modelUrl: "/models/techpoint-store.glb",
    labelUz: "3D texnika do'koni (Blender)",
    labelRu: "3D магазин техники (Blender)",
    dimensions: "6.8 × 4.4 × 3.2 m",
  },
};

export function getBoutiqueModel(slug: string): BoutiqueModelInfo | null {
  return BOUTIQUE_MODELS[slug.toLowerCase()] ?? null;
}
