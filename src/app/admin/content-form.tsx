import {
  getKnownEditorialImages,
  type EditorialEntry,
} from "@/lib/editorial-content";
import { listEditorialMedia } from "@/lib/editorial-media";
import { EditorialFormClient } from "./editorial-form-client";
import { utcToLocalDateTime } from "@/lib/publication-time";

export async function EditorialForm({
  entry,
  defaultType,
}: {
  entry?: EditorialEntry;
  defaultType?: EditorialEntry["type"];
}) {
  const entryType = entry?.type ?? defaultType ?? "post";
  const content = entry?.content ?? [];
  const images = [...getKnownEditorialImages(), ...(await listEditorialMedia())];
  if (entry?.featuredImage && !images.some((image) => image.src === entry.featuredImage?.src)) {
    images.push(entry.featuredImage);
  }
  return (
    <EditorialFormClient
      entry={entry}
      entryType={entryType}
      content={content}
      images={images}
      defaultPublishAtLocal={
        entry
          ? utcToLocalDateTime(
              entry.publishedAtUtc ?? `${entry.date} 00:00:00`,
              entry.publicationTimezone ?? "Asia/Kolkata",
            )
          : utcToLocalDateTime(new Date().toISOString(), "Asia/Kolkata")
      }
      defaultTimezone={entry?.publicationTimezone ?? "Asia/Kolkata"}
    />
  );
}
