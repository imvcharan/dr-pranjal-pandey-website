"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createEditorialEntry,
  bulkUpdateEditorialEntries,
  findEntryById,
  setEditorialEntryPublished,
  updateEditorialEntry,
  purgeEditorialEntry,
  restoreEditorialRevision,
  restoreTrashedEditorialEntry,
  trashEditorialEntry,
} from "@/lib/editorial-data";
import { signInAdmin, signOutAdmin, requireAdmin } from "@/lib/admin-auth";
import { getClientAddress } from "@/lib/login-rate-limit";
import { headers } from "next/headers";
import { getDatabaseFailureMessage } from "@/lib/mysql";
import {
  parseEditorialContentNode,
  parseEditorialImage,
  getKnownEditorialImages,
  type EditorialContentNode,
  type TreatmentSection,
} from "@/lib/editorial-content";
import { findEditorialMedia, listEditorialMedia } from "@/lib/editorial-media";
import {
  getPublicationDateForSave,
  isReservedEditorialSlug,
} from "@/lib/editorial-workflows.mjs";
import { localDateTimeToUtc } from "@/lib/publication-time";
import {
  parseTreatmentSections,
  treatmentSectionDefinitions,
} from "@/lib/treatment-sections";

export type LoginActionState = { error?: string };
export type EditorialSaveState = { error?: string };

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const address = getClientAddress(await headers());
  let result: Awaited<ReturnType<typeof signInAdmin>>;
  try {
    result = await signInAdmin(email, password, address);
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error
      ? error.code
      : undefined;
    const message = getDatabaseFailureMessage(error);
    if (message) {
      console.error("Admin sign-in database failure:", code);
      return { error: `Sign-in is temporarily unavailable. ${message}` };
    }
    throw error;
  }
  if (result.authenticated) {
    revalidatePath("/admin", "layout");
    redirect("/admin");
  }
  if ("retryAfterSeconds" in result) {
    return { error: "Too many sign-in attempts. Wait 15 minutes and try again." };
  }
  return {
    error: "Email or password is incorrect. " +
      `${result.attemptsRemaining} attempt${result.attemptsRemaining === 1 ? "" : "s"} remaining.`,
  };
}

export async function logoutAction() {
  await signOutAdmin();
  redirect("/admin/login");
}

function requiredField(formData: FormData, name: string, maxLength: number) {
  const value = String(formData.get(name) ?? "").trim();
  if (!value || value.length > maxLength) {
    throw new EditorialInputError(`Enter ${name}; it must be 1 to ${maxLength} characters.`);
  }
  return value;
}

function optionalField(formData: FormData, name: string, maxLength: number) {
  const value = String(formData.get(name) ?? "").trim();
  if (value.length > maxLength) {
    throw new EditorialInputError(`${name} must be no more than ${maxLength} characters.`);
  }
  return value || undefined;
}

class EditorialInputError extends Error {}

function reportDatabaseFailure(context: string, error: unknown) {
  const message = getDatabaseFailureMessage(error);
  if (!message) {
    return undefined;
  }
  const code = error && typeof error === "object" && "code" in error
    ? error.code
    : undefined;
  console.error(`${context}:`, code ?? "unknown database error");
  return message;
}

async function validateEmbeddedContentMedia(nodes: EditorialContentNode[]) {
  const embeddedMedia = new Map<
    string,
    Extract<EditorialContentNode, { type: "element" }>["attributes"]
  >();
  const visit = (items: EditorialContentNode[]) => {
    for (const node of items) {
      if (node.type !== "element") continue;
      if (node.tag === "img" && node.attributes.src?.startsWith("/api/editorial-media/")) {
        embeddedMedia.set(node.attributes.src, node.attributes);
      }
      visit(node.children);
    }
  };
  visit(nodes);
  if (!embeddedMedia.size) {
    return;
  }
  const mediaImages = await listEditorialMedia();
  const media = new Map<string, (typeof mediaImages)[number]>();
  for (const image of mediaImages) {
    media.set(image.src, image);
  }
  for (const [src, attributes] of embeddedMedia) {
    const image = media.get(src);
    if (
      !image ||
      image.alt !== attributes.alt ||
      image.width !== Number(attributes.width) ||
      image.height !== Number(attributes.height)
    ) {
      throw new EditorialInputError("An embedded image is no longer available in the media library.");
    }
  }
}

async function readContent(
  formData: FormData,
  allowEmpty = false,
): Promise<EditorialContentNode[]> {
  const serialized = String(formData.get("contentJson") ?? "");
  if (!serialized || serialized.length > 500_000) {
    throw new EditorialInputError("Content is empty or too large to save.");
  }
  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch (error) {
    throw new EditorialInputError("Article formatting could not be validated.", { cause: error });
  }
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
    throw new EditorialInputError("Article content cannot be empty.");
  }
  let nodes: EditorialContentNode[];
  try {
    nodes = value.map((node, index) =>
      parseEditorialContentNode(node, `content[${index}]`),
    );
  } catch (error) {
    if (error instanceof Error) {
      throw new EditorialInputError(error.message, { cause: error });
    }
    throw error;
  }
  const hasMeaningfulContent = (items: EditorialContentNode[]): boolean =>
    items.some((node) =>
      node.type === "text"
        ? Boolean(node.text.trim())
        : node.tag === "img" || hasMeaningfulContent(node.children),
    );
  if (!allowEmpty && !hasMeaningfulContent(nodes)) {
    throw new EditorialInputError("Add text or an image before saving.");
  }
  await validateEmbeddedContentMedia(nodes);
  return nodes;
}

async function readTreatmentSections(formData: FormData): Promise<TreatmentSection[]> {
  let totalSize = 0;
  const sections = treatmentSectionDefinitions.map(({ key }) => {
    const serialized = String(formData.get(`treatmentSection-${key}`) ?? "");
    totalSize += serialized.length;
    if (!serialized || totalSize > 200_000) {
      throw new EditorialInputError("Treatment sections are missing or too large to save.");
    }
    let content: unknown;
    try {
      content = JSON.parse(serialized);
    } catch (error) {
      throw new EditorialInputError("Treatment section formatting could not be validated.", {
        cause: error,
      });
    }
    if (!Array.isArray(content)) {
      throw new EditorialInputError("Treatment section content must be a list.");
    }
    return { key, content };
  });

  let parsedSections: TreatmentSection[];
  try {
    parsedSections = parseTreatmentSections(sections);
  } catch (error) {
    if (error instanceof Error) {
      throw new EditorialInputError(error.message, { cause: error });
    }
    throw error;
  }
  await validateEmbeddedContentMedia(
    parsedSections.flatMap((section) => section.content),
  );
  return parsedSections;
}

async function readFeaturedImage(formData: FormData) {
  const value = String(formData.get("featuredImage") ?? "");
  if (!value) {
    return null;
  }

  try {
    const image = parseEditorialImage(JSON.parse(value), "featuredImage");
    if (!image) {
      throw new Error("Image is not in the site library.");
    }
    const knownImage =
      getKnownEditorialImages().find((known) => known.src === image.src) ??
      await findEditorialMedia(image.src);
    if (
      !knownImage ||
      knownImage.alt !== image.alt ||
      knownImage.width !== image.width ||
      knownImage.height !== image.height
    ) {
      throw new Error("Image is not in the site library.");
    }
    return knownImage;
  } catch (error) {
    if (getDatabaseFailureMessage(error)) {
      throw error;
    }
    if (error instanceof Error) {
      throw new EditorialInputError("Choose a valid image from the site library.", {
        cause: error,
      });
    }
    throw error;
  }
}

async function readEntry(formData: FormData, expectedType: "post" | "treatment") {
  if (formData.get("type") !== expectedType) {
    throw new EditorialInputError("This form belongs to another content area. Reload it and try again.");
  }
  const typeValue = expectedType;
  const slug = requiredField(formData, "slug", 191);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new EditorialInputError("Slug must use lowercase letters, numbers and single hyphens.");
  }
  if (isReservedEditorialSlug(slug)) {
    throw new EditorialInputError("That slug is reserved for a site route.");
  }
  const publishAtLocal = requiredField(formData, "publishAtLocal", 16);
  const timezone = requiredField(formData, "timezone", 64);
  if (!["Asia/Kolkata", "UTC", "Europe/London", "America/New_York"].includes(timezone)) {
    throw new EditorialInputError("Choose a supported publication timezone.");
  }
  let publishedAtUtc: string;
  try {
    publishedAtUtc = localDateTimeToUtc(publishAtLocal, timezone);
  } catch (error) {
    if (error instanceof Error) {
      throw new EditorialInputError(error.message, { cause: error });
    }
    throw error;
  }
  const date = publishAtLocal.slice(0, 10);

  return {
    type: typeValue,
    slug,
    title: requiredField(formData, "title", 255),
    seoTitle: optionalField(formData, "seoTitle", 255),
    metaDescription: optionalField(formData, "metaDescription", 320),
    focusKeyword: optionalField(formData, "focusKeyword", 191),
    date,
    category: typeValue === "post" ? requiredField(formData, "category", 120) : null,
    excerpt: requiredField(formData, "excerpt", 5_000),
    content: await readContent(formData, typeValue === "treatment"),
    treatmentSections: typeValue === "treatment"
      ? await readTreatmentSections(formData)
      : null,
    featuredImage: await readFeaturedImage(formData),
    published: formData.get("published") === "on",
    publishedAtUtc,
    publicationTimezone: timezone,
  } as const;
}

function revalidateEditorialPages(slug?: string) {
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/treatments");
  revalidatePath("/sitemap.xml");
  if (slug) {
    revalidatePath(`/${slug}`);
  }
}

type EditorialContentType = "post" | "treatment";

function readContentTypeScope(formData: FormData): EditorialContentType | undefined {
  const type = String(formData.get("type") ?? "");
  if (!type) {
    return undefined;
  }
  if (type !== "post" && type !== "treatment") {
    throw new Error("Choose a valid content area.");
  }
  return type;
}

function adminContentNoticePath(type: EditorialContentType | undefined, notice: string) {
  const params = new URLSearchParams();
  if (type) {
    params.set("type", type);
  }
  params.set("notice", notice);
  return `/admin/library?${params.toString()}#entry-list-heading`;
}

async function saveEditorialEntryForType(
  _previousState: EditorialSaveState,
  formData: FormData,
  expectedType: "post" | "treatment",
): Promise<EditorialSaveState> {
  const actor = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  let entry: Awaited<ReturnType<typeof readEntry>>;
  try {
    entry = await readEntry(formData, expectedType);
  } catch (error) {
    if (error instanceof EditorialInputError) {
      return { error: error.message };
    }
    const databaseMessage = reportDatabaseFailure("Admin content validation database failure", error);
    if (databaseMessage) {
      return { error: `Could not validate the selected content. ${databaseMessage}` };
    }
    throw error;
  }

  if (id) {
    const previous = await findEntryById(id);
    if (!previous) {
      return { error: "This content was removed or is no longer available. Reload the library." };
    }
    if (previous.type !== expectedType) {
      return { error: "This item belongs to another content area. Reload the library." };
    }
    const savedEntry = {
      ...entry,
      date: getPublicationDateForSave(
        previous.date,
        previous.publishedAtUtc,
        entry.date,
        entry.publishedAtUtc,
      ),
    };
    try {
      await updateEditorialEntry(id, savedEntry, actor);
    } catch (error) {
      if (isDuplicateSlugError(error)) {
        return { error: "That URL slug is already in use. Choose another slug." };
      }
      const databaseMessage = reportDatabaseFailure("Admin content update database failure", error);
      if (databaseMessage) {
        return { error: `Could not save changes. ${databaseMessage}` };
      }
      throw error;
    }
    revalidateEditorialPages(previous.slug);
    revalidateEditorialPages(savedEntry.slug);
    redirect(`/admin/library?type=${expectedType}&notice=saved#entry-list-heading`);
  }

  try {
    await createEditorialEntry(entry, actor);
  } catch (error) {
    if (isDuplicateSlugError(error)) {
      return { error: "That URL slug is already in use. Choose another slug." };
    }
    const databaseMessage = reportDatabaseFailure("Admin content creation database failure", error);
    if (databaseMessage) {
      return { error: `Could not create content. ${databaseMessage}` };
    }
    throw error;
  }
  revalidateEditorialPages(entry.slug);
  redirect(`/admin/library?type=${expectedType}&notice=created#entry-list-heading`);
}

export async function saveBlogEntryAction(
  previousState: EditorialSaveState,
  formData: FormData,
): Promise<EditorialSaveState> {
  return saveEditorialEntryForType(previousState, formData, "post");
}

export async function saveTreatmentEntryAction(
  previousState: EditorialSaveState,
  formData: FormData,
): Promise<EditorialSaveState> {
  return saveEditorialEntryForType(previousState, formData, "treatment");
}

function isDuplicateSlugError(
  error: unknown,
): error is Error & { code: "ER_DUP_ENTRY" } {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === "ER_DUP_ENTRY"
  );
}

export async function toggleEditorialEntryAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = requiredField(formData, "id", 36);
  const expectedType = readContentTypeScope(formData);
  const entry = await findEntryById(id);
  if (!entry) {
    throw new Error("The editorial entry no longer exists.");
  }
  if (expectedType && entry.type !== expectedType) {
    throw new Error("This item belongs to another content area. Reload the library.");
  }
  const published = formData.get("published") === "true";
  await setEditorialEntryPublished(id, published, actor, expectedType);
  revalidateEditorialPages(entry.slug);
  redirect(adminContentNoticePath(expectedType, "updated"));
}

export async function deleteEditorialEntryAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = requiredField(formData, "id", 36);
  const expectedType = readContentTypeScope(formData);
  const entry = await findEntryById(id);
  if (!entry) {
    throw new Error("The editorial entry no longer exists.");
  }
  if (expectedType && entry.type !== expectedType) {
    throw new Error("This item belongs to another content area. Reload the library.");
  }
  await trashEditorialEntry(id, actor, expectedType);
  revalidateEditorialPages(entry.slug);
  revalidatePath("/admin/trash");
  redirect(adminContentNoticePath(expectedType, "trashed"));
}

export async function restoreTrashedEntryAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = requiredField(formData, "id", 36);
  const slug = await restoreTrashedEditorialEntry(id, actor);
  revalidateEditorialPages(slug);
  revalidatePath("/admin/trash");
  redirect("/admin/trash?notice=restored");
}

export async function purgeTrashedEntryAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = requiredField(formData, "id", 36);
  await purgeEditorialEntry(id, actor);
  revalidatePath("/admin/trash");
  redirect("/admin/trash?notice=purged");
}

export async function restoreEditorialRevisionAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = requiredField(formData, "id", 36);
  const revision = Number(formData.get("revision"));
  if (!Number.isSafeInteger(revision) || revision < 1) {
    throw new Error("Choose a valid revision.");
  }
  const entry = await findEntryById(id);
  if (!entry) {
    throw new Error("The editorial entry no longer exists.");
  }
  let restoredSlug: string;
  try {
    restoredSlug = await restoreEditorialRevision(id, revision, actor);
  } catch (error) {
    if (isDuplicateSlugError(error)) {
      redirect(`/admin/content/${id}/history?error=slug-conflict`);
    }
    throw error;
  }
  revalidateEditorialPages(entry.slug);
  revalidateEditorialPages(restoredSlug);
  redirect(`/admin/content/${id}/history?notice=revision-restored`);
}

export async function bulkEditorialEntriesAction(
  _previousState: EditorialSaveState,
  formData: FormData,
): Promise<EditorialSaveState> {
  const actor = await requireAdmin();
  const expectedType = readContentTypeScope(formData);
  const operation = String(formData.get("operation") ?? "");
  const bulkOperation = operation === "publish" || operation === "unpublish" || operation === "trash"
    ? operation
    : undefined;
  const ids = [...new Set(formData.getAll("ids").map(String))]
    .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))
    .slice(0, 50);
  if (!ids.length || !bulkOperation) {
    return { error: "Select at least one item and choose an action." };
  }
  try {
    const updatedSlugs = await bulkUpdateEditorialEntries(
      ids,
      bulkOperation,
      actor,
      expectedType,
    );
    for (const slug of updatedSlugs) {
      revalidateEditorialPages(slug);
    }
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes("No changes were made") ||
        error.message.includes("another content area"))
    ) {
      return { error: error.message };
    }
    const databaseMessage = reportDatabaseFailure("Admin bulk operation database failure", error);
    if (databaseMessage) {
      return { error: `The bulk operation could not be completed. ${databaseMessage}` };
    }
    throw error;
  }
  revalidatePath("/admin");
  revalidatePath("/admin/trash");
  redirect(adminContentNoticePath(expectedType, `bulk-${operation}`));
}
