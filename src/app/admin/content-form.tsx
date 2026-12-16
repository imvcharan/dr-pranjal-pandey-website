import { io } from "next/cache";
import {
  getKnownEditorialImages,
  hasRichEditorialFormatting,
  type EditorialEntry,
} from "@/lib/editorial-content";
import { contentToPlainText } from "@/lib/editorial-data";
import { EditorialFormClient } from "./editorial-form-client";

export async function EditorialForm({ entry }: { entry?: EditorialEntry }) {
  const content = entry?.content ?? [];
  const contentText = contentToPlainText(content);
  const images = getKnownEditorialImages();
  if (entry?.featuredImage && !images.some((image) => image.src === entry.featuredImage?.src)) {
    images.push(entry.featuredImage);
  }
  await io();

  return (
    <EditorialFormClient
      entry={entry}
      content={content}
      contentText={contentText}
      hasRichFormatting={hasRichEditorialFormatting(content)}
      images={images}
      defaultDate={entry?.date ?? new Date().toISOString().slice(0, 10)}
    />
  );
}
