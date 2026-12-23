import type { Metadata } from "next";
import type { EditorialImage, EditorialSeoFields } from "@/lib/editorial-content";

const siteUrl = "https://www.drpranjal.com";

type EditorialMetadataSource = EditorialSeoFields & {
  slug: string;
  title: string;
  excerpt: string;
  featuredImage?: EditorialImage | null;
  type?: "post" | "treatment";
  category?: string;
};

function toIsoDateTime(value?: string) {
  if (!value) {
    return undefined;
  }
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00Z`
    : /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value.replace(" ", "T")}Z`;
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.valueOf()) ? undefined : parsed.toISOString();
}

function cleanTitle(value?: string) {
  return value?.trim().replace(/\s*\|+\s*$/, "").trim() ?? "";
}

export function getEditorialMetadata(entry: EditorialMetadataSource): Metadata {
  const canonical = entry.canonicalPath || `/${entry.slug}/`;
  const title = cleanTitle(entry.seoTitle) || cleanTitle(entry.title);
  const description = entry.metaDescription?.trim() || entry.excerpt?.trim() || undefined;
  const ogTitle = cleanTitle(entry.ogTitle) || title;
  const ogDescription = entry.ogDescription?.trim() || description || entry.excerpt;
  const image = entry.ogImage ?? entry.featuredImage;
  const imageUrl = image ? `${siteUrl}${image.src}` : undefined;
  const publishedTime = toIsoDateTime(entry.publishedAtUtc);
  const modifiedTime = toIsoDateTime(entry.updatedAt);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: {
      index: entry.robotsIndex ?? true,
      follow: entry.robotsFollow ?? true,
      "max-image-preview": entry.robotsMaxImagePreview ?? "large",
      "max-snippet": entry.robotsMaxSnippet ?? -1,
      "max-video-preview": entry.robotsMaxVideoPreview ?? -1,
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: `${siteUrl}${canonical}`,
      siteName: entry.ogSiteName || "Dr. Pranjal Pandey",
      locale: entry.ogLocale || "en_IN",
      type: entry.ogType || (entry.type === "post" ? "article" : "website"),
      images: image && imageUrl
        ? [
            {
              url: imageUrl,
              alt: image.alt,
              width: image.width,
              height: image.height,
            },
          ]
        : undefined,
      ...(entry.type === "post"
        ? {
            publishedTime,
            modifiedTime,
            authors: [siteUrl],
            section: entry.category,
          }
        : {}),
    },
    twitter: {
      card: entry.twitterCard || "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}
