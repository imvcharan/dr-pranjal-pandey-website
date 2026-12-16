"use server";

import {
  createEditorialMedia,
  EditorialMediaInputError,
} from "@/lib/editorial-media";
import { requireEditor } from "@/lib/admin-auth";
import { getDatabaseFailureMessage } from "@/lib/mysql";
import type { EditorialImage } from "@/lib/editorial-content";

export type MediaUploadState = {
  error?: string;
  image?: EditorialImage;
};

export async function uploadEditorialMediaAction(
  _previousState: MediaUploadState,
  formData: FormData,
): Promise<MediaUploadState> {
  const actor = await requireEditor();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image to upload." };
  }
  try {
    const image = await createEditorialMedia(
      file,
      String(formData.get("altText") ?? ""),
      actor.email,
    );
    return { image };
  } catch (error) {
    if (error instanceof EditorialMediaInputError) {
      return { error: error.message };
    }
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;
      console.error("Admin media upload database failure:", code ?? "unknown database error");
      return { error: `Could not store the image. ${databaseMessage}` };
    }
    throw error;
  }
}
