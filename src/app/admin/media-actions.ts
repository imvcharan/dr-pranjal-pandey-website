"use server";

import {
  createEditorialMedia,
  deleteUnusedEditorialMedia,
  EditorialMediaInputError,
} from "@/lib/editorial-media";
import { requireAdmin } from "@/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDatabaseFailureMessage } from "@/lib/mysql";
import type { EditorialImage } from "@/lib/editorial-content";

export type MediaUploadState = {
  error?: string;
  image?: EditorialImage;
};

export async function uploadEditorialMediaAction(
  previousState: MediaUploadState,
  formData: FormData,
): Promise<MediaUploadState> {
  const actor = await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image to upload.", image: previousState.image };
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
      return { error: error.message, image: previousState.image };
    }
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;
      console.error("Admin media upload database failure:", code ?? "unknown database error");
      return {
        error: `Could not store the image. ${databaseMessage}`,
        image: previousState.image,
      };
    }
    throw error;
  }
}

export async function deleteUnusedEditorialMediaAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    redirect("/admin/media?error=invalid-id");
  }

  let result: Awaited<ReturnType<typeof deleteUnusedEditorialMedia>>;
  try {
    result = await deleteUnusedEditorialMedia(id, actor.email);
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (!databaseMessage) {
      throw error;
    }
    const code = error && typeof error === "object" && "code" in error
      ? error.code
      : "unknown database error";
    console.error("Admin media deletion database failure:", code);
    redirect("/admin/media?error=database");
  }

  revalidatePath("/admin/media");
  if (result === "deleted") {
    redirect("/admin/media?notice=deleted");
  }
  if (result === "in-use") {
    redirect("/admin/media?error=in-use");
  }
  redirect("/admin/media?error=not-found");
}
