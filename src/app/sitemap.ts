import type { MetadataRoute } from "next";
import { listPublicEditorialEntries } from "@/lib/editorial-data";

const siteUrl = "https://www.drpranjal.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const editorialEntries = await listPublicEditorialEntries();

  return [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/blog`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/treatments`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/gallery`, changeFrequency: "yearly", priority: 0.5 },
    ...editorialEntries.map((entry) => {
      const isPost = entry.type === "post";
      return {
        url: `${siteUrl}/${entry.slug}`,
        lastModified: entry.updatedAt || entry.date || undefined,
        changeFrequency: isPost ? "monthly" as const : "yearly" as const,
        priority: isPost ? 0.7 : 0.75,
        images: entry.featuredImage
          ? [`${siteUrl}${entry.featuredImage.src}`]
          : undefined,
      };
    }),
  ];
}
