import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://skillnest-beige.vercel.app";

  return [
    {
      url: siteUrl,
      lastModified: new Date("2026-11-30"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
