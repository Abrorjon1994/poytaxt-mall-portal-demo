import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://poytaxt-mall-portal-demo.vercel.app"
).replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/panel/", "/dev-console/", "/pay/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
