import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://poytaxt-mall-portal-demo.vercel.app"
).replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: Array<{ path: string; priority: number; changeFrequency: "daily" | "weekly" }> = [
    { path: "/", priority: 1.0, changeFrequency: "daily" },
    { path: "/stores", priority: 0.9, changeFrequency: "daily" },
    { path: "/products", priority: 0.9, changeFrequency: "daily" },
    { path: "/map", priority: 0.9, changeFrequency: "weekly" },
    { path: "/map-3d", priority: 0.8, changeFrequency: "weekly" },
    { path: "/promos", priority: 0.9, changeFrequency: "daily" },
    { path: "/events", priority: 0.8, changeFrequency: "weekly" },
    { path: "/about", priority: 0.7, changeFrequency: "weekly" },
    { path: "/qr", priority: 0.6, changeFrequency: "weekly" },
    { path: "/mini", priority: 0.7, changeFrequency: "weekly" },
  ];

  return routes.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
