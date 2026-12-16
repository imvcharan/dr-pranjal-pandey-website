"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createEditorialEntry,
  deleteEditorialEntry,
  findEntryById,
  plainTextToContent,
  setEditorialEntryPublished,
  updateEditorialEntry,
  contentToPlainText,
} from "@/lib/editorial-data";
import { signInSuperadmin, signOutSuperadmin, requireSuperadmin } from "@/lib/admin-auth";
import { getClientAddress } from "@/lib/login-rate-limit";
import { headers } from "next/headers";
import {
  parseEditorialContentNode,
  parseEditorialImage,
  hasRichEditorialFormatting,
  getKnownEditorialImages,
  type EditorialContentNode,
} from "@/lib/editorial-content";

export type LoginActionState = { error?: string };
export type EditorialSaveState = { error?: string };

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const address = getClientAddress(await headers());
  let result: Awaited<ReturnType<typeof signInSuperadmin>>;
  try {
    result = await signInSuperadmin(email, password, address);
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error
      ? error.code
      : undefined;
    if (code === "ECONNREFUSED" || code === "ETIMEDOUT" || code === "ER_NO_SUCH_TABLE") {
      console.error("Superadmin sign-in database unavailable:", code);
      return { error: "Sign-in is temporarily unavailable. Check that MySQL is running and migrated." };
    }
    throw error;
  }
  if (result.authenticated) {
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
  await signOutSuperadmin();
  redirect("/admin/login");
}

function requiredField(formData: FormData, name: string, maxLength: number) {
  const value = String(formData.get(name) ?? "").trim();
  if (!value || value.length > maxLength) {
    throw new EditorialInputError(`Enter ${name}; it must be 1 to ${maxLength} characters.`);
  }
  return value;
}

class EditorialInputError extends Error {}

function readContent(formData: FormData): EditorialContentNode[] {
  const text = String(formData.get("contentText") ?? "");
  if (text.length > 200_000) {
    throw new EditorialInputError("Article content must be under 200,000 characters.");
  }

  const original = String(formData.get("contentOriginal") ?? "");
  if (original) {
    if (original.length > 500_000) {
      throw new EditorialInputError("Existing article content is too large to edit.");
    }
    let value: unknown;
    try {
      value = JSON.parse(original);
    } catch (error) {
      throw new EditorialInputError("The existing content could not be validated.", { cause: error });
    }
    if (!Array.isArray(value)) {
      throw new EditorialInputError("The existing content must be a list.");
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
    if (text.trim() && contentToPlainText(nodes) === text.trim()) {
      return nodes;
    }
    if (
      hasRichEditorialFormatting(nodes) &&
      formData.get("replaceFormatting") !== "on"
    ) {
      throw new EditorialInputError(
        "This article contains formatting. Confirm that you want to replace it with plain paragraphs.",
      );
    }
  }

  const nodes = plainTextToContent(text);
  if (nodes.length === 0) {
    throw new EditorialInputError("Content cannot be empty.");
  }
  return nodes;
}

function readFeaturedImage(formData: FormData) {
  const value = String(formData.get("featuredImage") ?? "");
  if (!value) {
    return null;
  }

  try {
    const image = parseEditorialImage(JSON.parse(value), "featuredImage");
    if (!image || !getKnownEditorialImages().some((known) => known.src === image.src)) {
      throw new Error("Image is not in the site library.");
    }
    return image;
  } catch (error) {
    if (error instanceof Error) {
      throw new EditorialInputError("Choose a valid image from the site library.", {
        cause: error,
      });
    }
    throw error;
  }
}

function readEntry(formData: FormData) {
  const typeValue = String(formData.get("type") ?? "");
  if (typeValue !== "post" && typeValue !== "treatment") {
    throw new EditorialInputError("Choose either an article or a treatment guide.");
  }
  const slug = requiredField(formData, "slug", 191);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new EditorialInputError("Slug must use lowercase letters, numbers and single hyphens.");
  }
  if (new Set(["admin", "api", "blog", "gallery", "treatments"]).has(slug)) {
    throw new EditorialInputError("That slug is reserved for a site route.");
  }
  const date = requiredField(formData, "date", 10);
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsedDate.valueOf()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new EditorialInputError("Enter a valid publication date.");
  }

  return {
    type: typeValue,
    slug,
    title: requiredField(formData, "title", 255),
    date,
    category: typeValue === "post" ? requiredField(formData, "category", 120) : null,
    excerpt: requiredField(formData, "excerpt", 5_000),
    content: readContent(formData),
    featuredImage: readFeaturedImage(formData),
    published: formData.get("published") === "on",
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

export async function saveEditorialEntryAction(
  _previousState: EditorialSaveState,
  formData: FormData,
): Promise<EditorialSaveState> {
  await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  let entry: ReturnType<typeof readEntry>;
  try {
    entry = readEntry(formData);
  } catch (error) {
    if (error instanceof EditorialInputError) {
      return { error: error.message };
    }
    throw error;
  }

  if (id) {
    const previous = await findEntryById(id);
    if (!previous) {
      return { error: "This content was removed or is no longer available. Reload the library." };
    }
    try {
      await updateEditorialEntry(id, entry);
    } catch (error) {
      if (isDuplicateSlugError(error)) {
        return { error: "That URL slug is already in use. Choose another slug." };
      }
      throw error;
    }
    revalidateEditorialPages(previous.slug);
    revalidateEditorialPages(entry.slug);
    redirect("/admin?notice=saved");
  }

  try {
    await createEditorialEntry(entry);
  } catch (error) {
    if (isDuplicateSlugError(error)) {
      return { error: "That URL slug is already in use. Choose another slug." };
    }
    throw error;
  }
  revalidateEditorialPages(entry.slug);
  redirect("/admin?notice=created");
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
  await requireSuperadmin();
  const id = requiredField(formData, "id", 36);
  const entry = await findEntryById(id);
  if (!entry) {
    throw new Error("The editorial entry no longer exists.");
  }
  const published = formData.get("published") === "true";
  await setEditorialEntryPublished(id, published);
  revalidateEditorialPages(entry.slug);
  redirect("/admin?notice=updated");
}

export async function deleteEditorialEntryAction(formData: FormData) {
  await requireSuperadmin();
  const id = requiredField(formData, "id", 36);
  const entry = await findEntryById(id);
  if (!entry) {
    throw new Error("The editorial entry no longer exists.");
  }
  await deleteEditorialEntry(id);
  revalidateEditorialPages(entry.slug);
  redirect("/admin?notice=deleted");
}
