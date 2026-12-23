import type { MetadataRoute } from "next";
import { listPublicEditorialEntries } from "@/lib/editorial-data";
import { sitePages } from "@/lib/editorial-content";

const siteUrl = "https://www.drpranjal.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const editorialEntries = await listPublicEditorialEntries();
  const sourcePage = (slug: string) => sitePages.find((page) => page.slug === slug);
  const legacyPages = sitePages.filter((page) =>
    ["about-us", "contact-us"].includes(page.slug),
  );

  return [
    {
      url: siteUrl,
      lastModified: sourcePage("home")?.updatedAt || undefined,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/blog/`,
      lastModified: sourcePage("blog")?.updatedAt || undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    { url: `${siteUrl}/treatments/`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/faqs/`, changeFrequency: "monthly", priority: 0.65 },
    { url: `${siteUrl}/patient-stories/`, changeFrequency: "monthly", priority: 0.45 },
    { url: `${siteUrl}/privacy-policy/`, changeFrequency: "yearly", priority: 0.3 },
    {
      url: `${siteUrl}/gallery/`,
      lastModified: sourcePage("gallery")?.updatedAt || undefined,
      changeFrequency: "yearly",
      priority: 0.5,
    },
    ...legacyPages.map((page) => ({
        url: `${siteUrl}${page.canonicalPath || `/${page.slug}/`}`,
        lastModified: page.updatedAt || page.date || undefined,
        changeFrequency: "yearly" as const,
        priority: page.slug === "thanks" ? 0.2 : 0.7,
      })),
    ...editorialEntries.filter((entry) => entry.robotsIndex !== false).map((entry) => {
      const isPost = entry.type === "post";
      return {
        url: `${siteUrl}/${entry.slug}/`,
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
