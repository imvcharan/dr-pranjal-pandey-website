import { readEditorialMedia } from "@/lib/editorial-media";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const media = await readEditorialMedia(id);
  if (!media) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(media.file_data), {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Length": String(media.file_size),
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Type": media.mime_type,
      "Cross-Origin-Resource-Policy": "same-site",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
