import type { RowDataPacket } from "mysql2";
import { io } from "next/cache";
import treatmentDocumentContent from "@/data/treatment-document-content.json";
import treatmentDocumentSlugs from "@/data/treatment-document-slugs.json";
import {
  blogPosts,
  editorialEntries,
  parseEditorialContentNode,
  parseEditorialImage,
  treatments,
  type BlogPost,
  type EditorialContentNode,
  type EditorialEntry,
  type TreatmentEntry,
} from "@/lib/editorial-content";
import {
  buildTreatmentSectionsFromLegacy,
  parseTreatmentSections,
} from "@/lib/treatment-sections";
import { resolvePublicFeaturedImage } from "@/lib/editorial-workflows.mjs";
import {
  getDatabaseFailureMessage,
  getMysqlPool,
  hasDatabaseConfiguration,
} from "@/lib/mysql";

function getImportedTreatmentSectionsBySlug() {
  const documentSectionsByTitle = new Map<string, unknown>();
  for (const [index, document] of treatmentDocumentContent.entries()) {
    if (
      typeof document !== "object" ||
      document === null ||
      !("title" in document) ||
      typeof document.title !== "string" ||
      !("sections" in document) ||
      documentSectionsByTitle.has(document.title)
    ) {
      throw new Error(`Invalid treatment document content at index ${index}.`);
    }
    documentSectionsByTitle.set(document.title, document.sections);
  }

  const sectionsBySlug = new Map<string, ReturnType<typeof parseTreatmentSections>>();
  for (const [title, slugs] of Object.entries(treatmentDocumentSlugs)) {
    const rawSections = documentSectionsByTitle.get(title);
    if (
      rawSections === undefined ||
      !Array.isArray(slugs) ||
      !slugs.every((slug) => typeof slug === "string")
    ) {
      throw new Error(`Treatment document mapping is invalid for "${title}".`);
    }
    const sections = parseTreatmentSections(
      rawSections,
      `treatmentDocumentContent.${title}.sections`,
    );
    for (const slug of slugs) {
      if (sectionsBySlug.has(slug)) {
        throw new Error(`Treatment document slug is mapped more than once: "${slug}".`);
      }
      sectionsBySlug.set(slug, sections);
    }
  }

  if (documentSectionsByTitle.size !== Object.keys(treatmentDocumentSlugs).length) {
    throw new Error("Treatment document content and slug mapping inventories do not match.");
  }
  return sectionsBySlug;
}

const importedTreatmentSectionsBySlug = getImportedTreatmentSectionsBySlug();
const importedEditorialEntries = editorialEntries.map((entry) => {
  if (entry.type !== "treatment") {
    return entry;
  }
  const treatmentSections = importedTreatmentSectionsBySlug.get(entry.slug);
  return treatmentSections ? { ...entry, treatmentSections } : entry;
});

function logPublicEditorialFallback(error: unknown) {
  const code = error && typeof error === "object" && "code" in error
    ? error.code
    : undefined;
  console.error(
    "Public editorial database read failed; serving imported content:",
    code ?? "database configuration or connection failure",
  );
}

type EditorialRow = RowDataPacket & {
  id: string;
  type: "POST" | "TREATMENT";
  slug: string;
  title: string;
  seo_title: string | null;
  meta_description: string | null;
  focus_keyword: string | null;
  published_on: string;
  published_at_utc: string | null;
  publication_timezone: string;
  category: string | null;
  excerpt: string;
  featured_image: unknown;
  content: unknown;
  treatment_sections: unknown;
  published: number | boolean;
  updated_at: string;
  scheduled?: number | boolean;
  deleted_at?: string | null;
};

export type EditorialSummary =
  | (Omit<BlogPost, "content"> & { isScheduled?: boolean })
  | (Omit<TreatmentEntry, "content"> & { isScheduled?: boolean });

export type EditorialAdminFilters = {
  query?: string;
  type?: "post" | "treatment";
  status?: "published" | "scheduled" | "draft";
  image?: "missing";
  page: number;
  pageSize: number;
  sort?: "title" | "type" | "status" | "updated";
  order?: "asc" | "desc";
};

export type EditorialAdminPage = {
  entries: EditorialSummary[];
  totalFiltered: number;
  totalEntries: number;
  totalPosts: number;
  totalTreatments: number;
  totalPublished: number;
  totalDrafts: number;
  totalScheduled: number;
  totalMissingFeaturedImages: number;
};

function parseJsonColumn(value: unknown, column: string): unknown {
  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error(`Invalid JSON in editorial_entries.${column}.`, { cause: error });
  }
}

function parseEditorialRevisionSnapshot(value: unknown): EditorialEntryInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Invalid editorial revision: snapshot must be an object.");
  }
  const snapshot = value as Record<string, unknown>;
  if (snapshot.type !== "post" && snapshot.type !== "treatment") {
    throw new Error("Invalid editorial revision: unsupported content type.");
  }
  const stringValue = (key: string, maxLength: number) => {
    const item = snapshot[key];
    if (typeof item !== "string" || !item.trim() || item.length > maxLength) {
      throw new Error(`Invalid editorial revision: ${key} is invalid.`);
    }
    return item;
  };
  const optionalStringValue = (key: string, maxLength: number) => {
    const item = snapshot[key];
    if (item === undefined || item === null || item === "") {
      return undefined;
    }
    if (typeof item !== "string" || item.length > maxLength) {
      throw new Error(`Invalid editorial revision: ${key} is invalid.`);
    }
    return item;
  };
  const slug = stringValue("slug", 191);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Invalid editorial revision: slug is invalid.");
  }
  const date = stringValue("date", 10);
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsedDate.valueOf()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new Error("Invalid editorial revision: date is invalid.");
  }
  const timestamp = stringValue("publishedAtUtc", 25);
  const timestampMatch = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:Z)?$/.exec(timestamp);
  const timestampDate = timestampMatch
    ? new Date(`${timestampMatch[1]}T00:00:00Z`)
    : undefined;
  if (
    !timestampMatch ||
    !timestampDate ||
    Number.isNaN(timestampDate.valueOf()) ||
    timestampDate.toISOString().slice(0, 10) !== timestampMatch[1] ||
    Number(timestampMatch[2]) > 23 ||
    Number(timestampMatch[3]) > 59 ||
    Number(timestampMatch[4]) > 59
  ) {
    throw new Error("Invalid editorial revision: publication time is invalid.");
  }
  const publicationTimezone = stringValue("publicationTimezone", 64);
  if (!["Asia/Kolkata", "UTC", "Europe/London", "America/New_York"].includes(publicationTimezone)) {
    throw new Error("Invalid editorial revision: publication timezone is unsupported.");
  }
  const rawContent = snapshot.content;
  if (!Array.isArray(rawContent) || rawContent.length === 0) {
    if (snapshot.type !== "treatment") {
      throw new Error("Invalid editorial revision: content must be a non-empty list.");
    }
  }
  if (!Array.isArray(rawContent)) {
    throw new Error("Invalid editorial revision: content must be a list.");
  }
  const content = rawContent.map((node, index) =>
    parseEditorialContentNode(node, `revision.content[${index}]`),
  );
  const rawCategory = snapshot.category;
  let category: string | null = null;
  if (snapshot.type === "post") {
    if (typeof rawCategory !== "string" || !rawCategory.trim() || rawCategory.length > 120) {
      throw new Error("Invalid editorial revision: category is invalid.");
    }
    category = rawCategory;
  }
  if (typeof snapshot.published !== "boolean") {
    throw new Error("Invalid editorial revision: publication state is invalid.");
  }
  const featuredImage = parseEditorialImage(snapshot.featuredImage, "revision.featuredImage");
  let treatmentSections = null;
  if (snapshot.type === "treatment") {
    treatmentSections = snapshot.treatmentSections === undefined
      ? buildTreatmentSectionsFromLegacy(
          stringValue("title", 255),
          content,
          featuredImage,
          slug,
        )
      : parseTreatmentSections(snapshot.treatmentSections, "revision.treatmentSections");
  }
  return {
    type: snapshot.type,
    slug,
    title: stringValue("title", 255),
    seoTitle: optionalStringValue("seoTitle", 255),
    metaDescription: optionalStringValue("metaDescription", 320),
    focusKeyword: optionalStringValue("focusKeyword", 191),
    date,
    publishedAtUtc: timestamp.replace("T", " ").replace(/Z$/, ""),
    publicationTimezone,
    category,
    excerpt: stringValue("excerpt", 5_000),
    featuredImage,
    content,
    treatmentSections,
    published: snapshot.published,
  };
}

function mapEditorialRow(row: EditorialRow): EditorialEntry {
  const isPost = row.type === "POST";
  const importedEntry = importedEditorialEntries.find((entry) => entry.slug === row.slug);
  const rawContent = parseJsonColumn(row.content, "content");
  if (!Array.isArray(rawContent)) {
    throw new Error(`Invalid editorial entry "${row.slug}": content must be a list.`);
  }

  const parsedContent = rawContent.map((node, index) =>
    parseEditorialContentNode(node, `editorial_entries.${row.slug}.content[${index}]`),
  );
  const featuredImage = parseEditorialImage(
    parseJsonColumn(row.featured_image, "featured_image"),
    `editorial_entries.${row.slug}.featured_image`,
  );
  let treatmentSections: TreatmentEntry["treatmentSections"] = null;
  if (!isPost) {
    const rawTreatmentSections = parseJsonColumn(row.treatment_sections, "treatment_sections");
    treatmentSections = rawTreatmentSections === null
      ? buildTreatmentSectionsFromLegacy(
          row.title,
          parsedContent,
          featuredImage,
          row.slug,
        )
      : parseTreatmentSections(
          rawTreatmentSections,
          `editorial_entries.${row.slug}.treatment_sections`,
        );
  }
  const entry = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    ...(row.seo_title || importedEntry?.seoTitle
      ? { seoTitle: row.seo_title || importedEntry?.seoTitle }
      : {}),
    ...(row.meta_description || importedEntry?.metaDescription
      ? { metaDescription: row.meta_description || importedEntry?.metaDescription }
      : {}),
    ...(importedEntry?.canonicalPath
      ? { canonicalPath: importedEntry.canonicalPath }
      : {}),
    ...(importedEntry?.ogTitle ? { ogTitle: importedEntry.ogTitle } : {}),
    ...(importedEntry?.ogDescription
      ? { ogDescription: importedEntry.ogDescription }
      : {}),
    ...(importedEntry?.ogLocale ? { ogLocale: importedEntry.ogLocale } : {}),
    ...(importedEntry?.ogType ? { ogType: importedEntry.ogType } : {}),
    ...(importedEntry?.ogImage !== undefined
      ? { ogImage: importedEntry.ogImage }
      : {}),
    ...(importedEntry?.twitterCard
      ? { twitterCard: importedEntry.twitterCard }
      : {}),
    ...(importedEntry?.robotsIndex !== undefined
      ? { robotsIndex: importedEntry.robotsIndex }
      : {}),
    ...(importedEntry?.robotsFollow !== undefined
      ? { robotsFollow: importedEntry.robotsFollow }
      : {}),
    ...(row.focus_keyword ? { focusKeyword: row.focus_keyword } : {}),
    date: row.published_on.slice(0, 10),
    publishedAtUtc: importedEntry?.publishedAtUtc ?? row.published_at_utc ?? undefined,
    publicationTimezone: row.publication_timezone,
    excerpt: row.excerpt,
    featuredImage,
    content: parsedContent,
    ...(isPost ? {} : { treatmentSections }),
    published: Boolean(row.published),
    updatedAt: importedEntry?.updatedAt ?? row.updated_at,
  };

  if (isPost) {
    return {
      ...entry,
      type: "post",
      category: row.category ?? "General",
    };
  }

  return { ...entry, type: "treatment" };
}

function mapEditorialSummary(row: EditorialRow): EditorialSummary {
  const isPost = row.type === "POST";
  const entry = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    ...(row.seo_title ? { seoTitle: row.seo_title } : {}),
    ...(row.meta_description ? { metaDescription: row.meta_description } : {}),
    ...(row.focus_keyword ? { focusKeyword: row.focus_keyword } : {}),
    date: row.published_on.slice(0, 10),
    publishedAtUtc: row.published_at_utc ?? undefined,
    publicationTimezone: row.publication_timezone,
    excerpt: row.excerpt,
    featuredImage: parseEditorialImage(
      parseJsonColumn(row.featured_image, "featured_image"),
      `editorial_entries.${row.slug}.featured_image`,
    ),
    published: Boolean(row.published),
    updatedAt: row.updated_at,
    isScheduled: Boolean(row.scheduled),
  };
  return isPost
    ? { ...entry, type: "post", category: row.category ?? "General" }
    : { ...entry, type: "treatment" };
}

function mapImportedSummary(entry: EditorialEntry): EditorialSummary {
  const { content, ...summary } = entry;
  void content;
  return summary;
}

function mapPublicEditorialSummary(row: EditorialRow): EditorialSummary {
  const summary = mapEditorialSummary(row);
  if (summary.type !== "treatment") {
    return summary;
  }
  const importedImage =
    treatments.find((treatment) => treatment.slug === summary.slug)?.featuredImage ?? null;
  const featuredImage = resolvePublicFeaturedImage(summary.featuredImage, importedImage);
  return featuredImage === summary.featuredImage
    ? summary
    : { ...summary, featuredImage };
}

export async function listPublicEditorialEntries(): Promise<EditorialSummary[]> {
  if (!hasDatabaseConfiguration()) {
    return importedEditorialEntries.map(mapImportedSummary);
  }

  await io();
  try {
    const [rows] = await getMysqlPool().query<EditorialRow[]>(
      `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
        DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
        category, excerpt, featured_image, published,
        (published = TRUE AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) > UTC_TIMESTAMP()) AS scheduled,
        DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
      FROM editorial_entries
      WHERE published = TRUE AND deleted_at IS NULL
        AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) <= UTC_TIMESTAMP()
      ORDER BY COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) DESC, title ASC`,
    );
    return rows.map(mapPublicEditorialSummary);
  } catch (error) {
    if (!getDatabaseFailureMessage(error)) {
      throw error;
    }
    logPublicEditorialFallback(error);
    return importedEditorialEntries.map(mapImportedSummary);
  }
}

export async function listAdminEditorialEntries(
  filters: EditorialAdminFilters,
): Promise<EditorialAdminPage> {
  if (!hasDatabaseConfiguration()) {
    const allEntries = importedEditorialEntries.map(mapImportedSummary);
    return {
      entries: allEntries,
      totalFiltered: allEntries.length,
      totalEntries: allEntries.length,
      totalPosts: blogPosts.length,
      totalTreatments: treatments.length,
      totalPublished: allEntries.length,
      totalDrafts: 0,
      totalScheduled: 0,
      totalMissingFeaturedImages: allEntries.filter((entry) => !entry.featuredImage).length,
    };
  }

  const conditions: string[] = [];
  const values: Array<string | number> = [];
  if (filters.query) {
    conditions.push("(LOWER(title) LIKE ? OR LOWER(slug) LIKE ?)");
    const term = `%${filters.query.toLowerCase()}%`;
    values.push(term, term);
  }
  if (filters.type) {
    conditions.push("type = ?");
    values.push(filters.type === "post" ? "POST" : "TREATMENT");
  }
  if (filters.status === "draft") {
    conditions.push("published = FALSE");
  } else if (filters.status === "scheduled") {
    conditions.push("published = TRUE AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) > UTC_TIMESTAMP()");
  } else if (filters.status === "published") {
    conditions.push("published = TRUE AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) <= UTC_TIMESTAMP()");
  }
  if (filters.image === "missing") {
    conditions.push("(featured_image IS NULL OR JSON_TYPE(featured_image) = 'NULL')");
  }
  conditions.push("deleted_at IS NULL");
  const where = `WHERE ${conditions.join(" AND ")}`;
  const countScope = filters.type ? "WHERE type = ?" : "";
  const countScopeValues = filters.type
    ? [filters.type === "post" ? "POST" : "TREATMENT"]
    : [];
  const offset = (filters.page - 1) * filters.pageSize;
  const sortColumns = {
    title: "title",
    type: "type",
    status: "published",
    updated: "updated_at",
  } as const;
  const sortColumn = sortColumns[filters.sort ?? "updated"] ?? "updated_at";
  const sortOrder = filters.order === "asc" ? "ASC" : "DESC";

  await io();
  const pool = getMysqlPool();
  const [[counts]] = await pool.query<Array<RowDataPacket & {
    total_entries: number;
    total_posts: number;
    total_treatments: number;
    total_published: number;
    total_drafts: number;
    total_scheduled: number;
    total_missing_featured_images: number;
  }>>(
    `SELECT COUNT(*) AS total_entries,
      SUM(type = 'POST') AS total_posts,
      SUM(type = 'TREATMENT') AS total_treatments,
      SUM(published = TRUE AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) <= UTC_TIMESTAMP()) AS total_published,
      SUM(published = FALSE) AS total_drafts,
      SUM(published = TRUE AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) > UTC_TIMESTAMP()) AS total_scheduled,
      SUM(featured_image IS NULL OR JSON_TYPE(featured_image) = 'NULL') AS total_missing_featured_images
    FROM editorial_entries ${countScope}${countScope ? " AND" : " WHERE"} deleted_at IS NULL`,
    countScopeValues,
  );
  const [[filtered]] = await pool.query<Array<RowDataPacket & { total_filtered: number }>>(
    `SELECT COUNT(*) AS total_filtered FROM editorial_entries ${where}`,
    values,
  );
  const [rows] = await pool.execute<EditorialRow[]>(
    `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
      DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      DATE_FORMAT(published_at_utc, '%Y-%m-%dT%H:%i:%sZ') AS published_at_utc,
      publication_timezone, category, excerpt, featured_image, published,
      (published = TRUE AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) > UTC_TIMESTAMP()) AS scheduled,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries ${where}
    ORDER BY ${sortColumn} ${sortOrder}, title ASC
    LIMIT ? OFFSET ?`,
    [...values, filters.pageSize, offset],
  );

  return {
    entries: rows.map(mapEditorialSummary),
    totalFiltered: Number(filtered.total_filtered),
    totalEntries: Number(counts.total_entries),
    totalPosts: Number(counts.total_posts ?? 0),
    totalTreatments: Number(counts.total_treatments ?? 0),
    totalPublished: Number(counts.total_published ?? 0),
    totalDrafts: Number(counts.total_drafts ?? 0),
    totalScheduled: Number(counts.total_scheduled ?? 0),
    totalMissingFeaturedImages: Number(counts.total_missing_featured_images ?? 0),
  };
}

export async function findPublishedEntryBySlug(
  slug: string,
): Promise<EditorialEntry | undefined> {
  if (!hasDatabaseConfiguration()) {
    return importedEditorialEntries.find((entry) => entry.slug === slug);
  }

  await io();
  try {
    const [rows] = await getMysqlPool().execute<EditorialRow[]>(
      `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
        DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
        DATE_FORMAT(published_at_utc, '%Y-%m-%dT%H:%i:%sZ') AS published_at_utc,
        publication_timezone, category, excerpt, featured_image, content, treatment_sections, published,
        DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
      FROM editorial_entries
      WHERE slug = ? AND published = TRUE AND deleted_at IS NULL
        AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) <= UTC_TIMESTAMP()
      LIMIT 1`,
      [slug],
    );
    return rows[0] ? mapEditorialRow(rows[0]) : undefined;
  } catch (error) {
    if (!getDatabaseFailureMessage(error)) {
      throw error;
    }
    logPublicEditorialFallback(error);
    return importedEditorialEntries.find((entry) => entry.slug === slug);
  }
}

export async function findEntryById(id: string): Promise<EditorialEntry | undefined> {
  await io();
  const [rows] = await getMysqlPool().execute<EditorialRow[]>(
    `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
      DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      DATE_FORMAT(published_at_utc, '%Y-%m-%dT%H:%i:%sZ') AS published_at_utc,
      publication_timezone, category, excerpt, featured_image, content, treatment_sections, published,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
    [id],
  );
  return rows[0] ? mapEditorialRow(rows[0]) : undefined;
}

export type EditorialEntryInput = {
  type: "post" | "treatment";
  slug: string;
  title: string;
  seoTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  date: string;
  publishedAtUtc: string;
  publicationTimezone: string;
  category: string | null;
  excerpt: string;
  featuredImage: EditorialEntry["featuredImage"];
  content: EditorialContentNode[];
  treatmentSections: TreatmentEntry["treatmentSections"];
  published: boolean;
};

type EditorialActor = { email: string };
export type EditorialBulkOperation = "publish" | "unpublish" | "trash";

function entrySnapshot(entry: EditorialEntry) {
  return {
    type: entry.type,
    slug: entry.slug,
    title: entry.title,
    seoTitle: entry.seoTitle ?? null,
    metaDescription: entry.metaDescription ?? null,
    focusKeyword: entry.focusKeyword ?? null,
    date: entry.date,
    publishedAtUtc: (entry.publishedAtUtc ?? `${entry.date} 00:00:00`)
      .replace("T", " ")
      .replace(/Z$/, ""),
    publicationTimezone: entry.publicationTimezone ?? "Asia/Kolkata",
    category: entry.type === "post" ? entry.category : null,
    excerpt: entry.excerpt,
    featuredImage: entry.featuredImage,
    content: entry.content,
    treatmentSections: entry.type === "treatment" ? entry.treatmentSections ?? null : null,
    published: entry.published ?? true,
  };
}

async function recordRevision(
  connection: Awaited<ReturnType<ReturnType<typeof getMysqlPool>["getConnection"]>>,
  id: string,
  revisionType: "CREATE" | "UPDATE" | "PUBLISH" | "TRASH" | "RESTORE",
  snapshot:
    | EditorialEntryInput
    | (ReturnType<typeof entrySnapshot> & { id?: string }),
  actorEmail: string,
) {
  await connection.execute(
    `INSERT INTO editorial_revisions (entry_id, revision_type, snapshot, actor_email)
    VALUES (?, ?, ?, ?)`,
    [id, revisionType, JSON.stringify(snapshot), actorEmail],
  );
}

async function recordAudit(
  connection: Awaited<ReturnType<ReturnType<typeof getMysqlPool>["getConnection"]>>,
  actorEmail: string,
  action: string,
  entryId: string,
  title: string,
) {
  await connection.execute(
    `INSERT INTO admin_audit_log (actor_email, action, entity_type, entity_id, details)
    VALUES (?, ?, 'EDITORIAL_ENTRY', ?, ?)`,
    [actorEmail, action, entryId, JSON.stringify({ title })],
  );
}

async function validateSnapshotMedia(
  connection: Awaited<ReturnType<ReturnType<typeof getMysqlPool>["getConnection"]>>,
  snapshot: EditorialEntryInput,
) {
  const expected = new Map<string, { alt: string; width: number; height: number }>();
  const addImage = (image: { src: string; alt: string; width: number; height: number } | null) => {
    if (!image || !image.src.startsWith("/api/editorial-media/")) {
      return;
    }
    expected.set(image.src.slice("/api/editorial-media/".length).toLowerCase(), image);
  };
  addImage(snapshot.featuredImage);
  const visit = (nodes: EditorialContentNode[]) => {
    for (const node of nodes) {
      if (node.type !== "element") continue;
      if (node.tag === "img") {
        addImage({
          src: node.attributes.src,
          alt: node.attributes.alt,
          width: Number(node.attributes.width),
          height: Number(node.attributes.height),
        });
      }
      visit(node.children);
    }
  };
  visit(snapshot.content);
  if (snapshot.treatmentSections) {
    for (const section of snapshot.treatmentSections) {
      visit(section.content);
    }
  }
  if (!expected.size) {
    return;
  }

  const ids = [...expected.keys()];
  const [rows] = await connection.execute<Array<RowDataPacket & {
    id: string;
    alt_text: string;
    width: number;
    height: number;
  }>>(
    `SELECT id, alt_text, width, height FROM editorial_media
    WHERE id IN (${ids.map(() => "?").join(",")}) FOR UPDATE`,
    ids,
  );
  const available = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    available.set(row.id, row);
  }
  for (const [id, image] of expected) {
    const stored = available.get(id);
    if (
      !stored ||
      stored.alt_text !== image.alt ||
      Number(stored.width) !== image.width ||
      Number(stored.height) !== image.height
    ) {
      throw new Error("The revision references an image that is no longer available.");
    }
  }
}

async function currentEntryForUpdate(
  connection: Awaited<ReturnType<ReturnType<typeof getMysqlPool>["getConnection"]>>,
  id: string,
  includeDeleted = false,
) {
  const [rows] = await connection.execute<EditorialRow[]>(
    `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
      DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      DATE_FORMAT(published_at_utc, '%Y-%m-%d %H:%i:%s') AS published_at_utc,
      publication_timezone, category, excerpt, featured_image, content, treatment_sections, published,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries WHERE id = ? AND deleted_at IS ${includeDeleted ? "NOT " : ""}NULL FOR UPDATE`,
    [id],
  );
  return rows[0] ? mapEditorialRow(rows[0]) : undefined;
}

export async function createEditorialEntry(entry: EditorialEntryInput, actor: EditorialActor) {
  const id = crypto.randomUUID();
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    await validateSnapshotMedia(connection, entry);
    await connection.execute(
      `INSERT INTO editorial_entries
        (id, type, slug, title, seo_title, meta_description, focus_keyword,
          published_on, published_at_utc, publication_timezone,
          category, excerpt, featured_image, content, treatment_sections, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        entry.type === "post" ? "POST" : "TREATMENT",
        entry.slug,
        entry.title,
        entry.seoTitle ?? null,
        entry.metaDescription ?? null,
        entry.focusKeyword ?? null,
        entry.date,
        entry.publishedAtUtc,
        entry.publicationTimezone,
        entry.category,
        entry.excerpt,
        entry.featuredImage ? JSON.stringify(entry.featuredImage) : null,
        JSON.stringify(entry.content),
        entry.treatmentSections ? JSON.stringify(entry.treatmentSections) : null,
        entry.published,
      ],
    );
    const snapshot = {
      ...entry,
      id,
    };
    await recordRevision(connection, id, "CREATE", snapshot, actor.email);
    await recordAudit(connection, actor.email, "ENTRY_CREATED", id, entry.title);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return id;
}

export async function updateEditorialEntry(
  id: string,
  entry: EditorialEntryInput,
  actor: EditorialActor,
) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const previous = await currentEntryForUpdate(connection, id);
    if (!previous) {
      throw new Error("The editorial entry no longer exists.");
    }
    if (previous.type !== entry.type) {
      throw new Error("An editorial entry cannot change content areas.");
    }
    await validateSnapshotMedia(connection, entry);
    await recordRevision(connection, id, "UPDATE", entrySnapshot(previous), actor.email);
    await connection.execute(
      `UPDATE editorial_entries
      SET type = ?, slug = ?, title = ?, seo_title = ?, meta_description = ?, focus_keyword = ?,
        published_on = ?, published_at_utc = ?, publication_timezone = ?, category = ?,
        excerpt = ?, featured_image = ?, content = ?, treatment_sections = ?, published = ?
      WHERE id = ? AND deleted_at IS NULL`,
      [
        entry.type === "post" ? "POST" : "TREATMENT",
        entry.slug,
        entry.title,
        entry.seoTitle ?? null,
        entry.metaDescription ?? null,
        entry.focusKeyword ?? null,
        entry.date,
        entry.publishedAtUtc,
        entry.publicationTimezone,
        entry.category,
        entry.excerpt,
        entry.featuredImage ? JSON.stringify(entry.featuredImage) : null,
        JSON.stringify(entry.content),
        entry.treatmentSections ? JSON.stringify(entry.treatmentSections) : null,
        entry.published,
        id,
      ],
    );
    await recordAudit(connection, actor.email, "ENTRY_UPDATED", id, entry.title);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function setEditorialEntryPublished(
  id: string,
  published: boolean,
  actor: EditorialActor,
  expectedType?: EditorialEntry["type"],
) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const previous = await currentEntryForUpdate(connection, id);
    if (!previous) {
      throw new Error("The editorial entry no longer exists.");
    }
    if (expectedType && previous.type !== expectedType) {
      throw new Error("The editorial entry belongs to another content area.");
    }
    await recordRevision(connection, id, "PUBLISH", entrySnapshot(previous), actor.email);
    await connection.execute(
      "UPDATE editorial_entries SET published = ? WHERE id = ? AND deleted_at IS NULL",
      [published, id],
    );
    await recordAudit(
      connection,
      actor.email,
      published ? "ENTRY_PUBLISHED" : "ENTRY_UNPUBLISHED",
      id,
      previous.title,
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function bulkUpdateEditorialEntries(
  ids: string[],
  operation: EditorialBulkOperation,
  actor: EditorialActor,
  expectedType?: EditorialEntry["type"],
) {
  const connection = await getMysqlPool().getConnection();
  const updatedSlugs: string[] = [];
  try {
    await connection.beginTransaction();
    for (const id of ids) {
      const previous = await currentEntryForUpdate(connection, id);
      if (!previous) {
        throw new Error("One or more selected items no longer exist. No changes were made.");
      }
      if (expectedType && previous.type !== expectedType) {
        throw new Error("One or more selected items belong to another content area. No changes were made.");
      }
      if (operation === "trash") {
        await recordRevision(connection, id, "TRASH", entrySnapshot(previous), actor.email);
        await connection.execute(
          "UPDATE editorial_entries SET deleted_at = UTC_TIMESTAMP(), deleted_by = ? WHERE id = ?",
          [actor.email, id],
        );
        await recordAudit(connection, actor.email, "ENTRY_TRASHED", id, previous.title);
      } else {
        const published = operation === "publish";
        await recordRevision(connection, id, "PUBLISH", entrySnapshot(previous), actor.email);
        await connection.execute(
          "UPDATE editorial_entries SET published = ? WHERE id = ? AND deleted_at IS NULL",
          [published, id],
        );
        await recordAudit(
          connection,
          actor.email,
          published ? "ENTRY_PUBLISHED" : "ENTRY_UNPUBLISHED",
          id,
          previous.title,
        );
      }
      updatedSlugs.push(previous.slug);
    }
    await connection.commit();
    return updatedSlugs;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listDeletedEditorialEntries(): Promise<EditorialSummary[]> {
  await io();
  const [rows] = await getMysqlPool().query<EditorialRow[]>(
    `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
      DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      DATE_FORMAT(published_at_utc, '%Y-%m-%dT%H:%i:%sZ') AS published_at_utc,
      publication_timezone, category, excerpt, featured_image, published,
      (published = TRUE AND COALESCE(published_at_utc, CONCAT(published_on, ' 00:00:00')) > UTC_TIMESTAMP()) AS scheduled,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC`,
  );
  return rows.map(mapEditorialSummary);
}

export async function trashEditorialEntry(
  id: string,
  actor: EditorialActor,
  expectedType?: EditorialEntry["type"],
) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const previous = await currentEntryForUpdate(connection, id);
    if (!previous) {
      throw new Error("The editorial entry no longer exists.");
    }
    if (expectedType && previous.type !== expectedType) {
      throw new Error("The editorial entry belongs to another content area.");
    }
    await recordRevision(connection, id, "TRASH", entrySnapshot(previous), actor.email);
    await connection.execute(
      "UPDATE editorial_entries SET deleted_at = UTC_TIMESTAMP(), deleted_by = ? WHERE id = ?",
      [actor.email, id],
    );
    await recordAudit(connection, actor.email, "ENTRY_TRASHED", id, previous.title);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function restoreTrashedEditorialEntry(id: string, actor: EditorialActor) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const previous = await currentEntryForUpdate(connection, id, true);
    if (!previous) {
      throw new Error("The editorial entry no longer exists.");
    }
    await recordRevision(connection, id, "RESTORE", entrySnapshot(previous), actor.email);
    await connection.execute(
      "UPDATE editorial_entries SET deleted_at = NULL, deleted_by = NULL WHERE id = ?",
      [id],
    );
    await recordAudit(connection, actor.email, "ENTRY_RESTORED", id, previous.title);
    await connection.commit();
    return previous.slug;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function purgeEditorialEntry(id: string, actor: EditorialActor) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const previous = await currentEntryForUpdate(connection, id, true);
    if (!previous) {
      throw new Error("The editorial entry no longer exists.");
    }
    await recordAudit(connection, actor.email, "ENTRY_PURGED", id, previous.title);
    await connection.execute("DELETE FROM editorial_revisions WHERE entry_id = ?", [id]);
    await connection.execute("DELETE FROM editorial_entries WHERE id = ?", [id]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listEditorialRevisions(id: string) {
  await io();
  const [rows] = await getMysqlPool().execute<Array<RowDataPacket & {
    id: number;
    revision_type: string;
    snapshot: unknown;
    actor_email: string;
    created_at: string;
  }>>(
    `SELECT id, revision_type, snapshot, actor_email,
      DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
    FROM editorial_revisions WHERE entry_id = ? ORDER BY created_at DESC, id DESC`,
    [id],
  );
  return rows.map((row) => ({
    id: Number(row.id),
    revisionType: row.revision_type,
    snapshot: parseJsonColumn(row.snapshot, "revision.snapshot") as Record<string, unknown>,
    actorEmail: row.actor_email,
    createdAt: row.created_at,
  }));
}

export async function restoreEditorialRevision(
  id: string,
  revisionId: number,
  actor: EditorialActor,
): Promise<string> {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const current = await currentEntryForUpdate(connection, id);
    if (!current) {
      throw new Error("The editorial entry no longer exists.");
    }
    const [rows] = await connection.execute<Array<RowDataPacket & { snapshot: unknown }>>(
      "SELECT snapshot FROM editorial_revisions WHERE id = ? AND entry_id = ? LIMIT 1",
      [revisionId, id],
    );
    if (!rows[0]) {
      throw new Error("The selected revision no longer exists.");
    }
    const snapshot = parseEditorialRevisionSnapshot(
      parseJsonColumn(rows[0].snapshot, "revision.snapshot"),
    );
    if (snapshot.type !== current.type) {
      throw new Error("A revision cannot restore an entry to another content area.");
    }
    await validateSnapshotMedia(connection, snapshot);
    await recordRevision(connection, id, "RESTORE", entrySnapshot(current), actor.email);
    await connection.execute(
      `UPDATE editorial_entries
      SET type = ?, slug = ?, title = ?, seo_title = ?, meta_description = ?, focus_keyword = ?,
        published_on = ?, published_at_utc = ?, publication_timezone = ?, category = ?,
        excerpt = ?, featured_image = ?, content = ?, treatment_sections = ?, published = ?
      WHERE id = ?`,
      [
        snapshot.type === "post" ? "POST" : "TREATMENT",
        snapshot.slug,
        snapshot.title,
        snapshot.seoTitle ?? null,
        snapshot.metaDescription ?? null,
        snapshot.focusKeyword ?? null,
        snapshot.date,
        snapshot.publishedAtUtc,
        snapshot.publicationTimezone,
        snapshot.category,
        snapshot.excerpt,
        snapshot.featuredImage ? JSON.stringify(snapshot.featuredImage) : null,
        JSON.stringify(snapshot.content),
        snapshot.treatmentSections ? JSON.stringify(snapshot.treatmentSections) : null,
        snapshot.published,
        id,
      ],
    );
    await recordAudit(connection, actor.email, "ENTRY_REVISION_RESTORED", id, snapshot.title);
    await connection.commit();
    return snapshot.slug;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function queryAdminAuditLog(
  limit: number,
  actorEmail?: string,
) {
  await io();
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 250);
  const whereClause = actorEmail ? "WHERE actor_email = ?" : "";
  const [rows] = await getMysqlPool().query<Array<RowDataPacket & {
    id: number;
    actor_email: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details: unknown;
    created_at: string;
  }>>(
    `SELECT id, actor_email, action, entity_type, entity_id, details,
      DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
    FROM admin_audit_log ${whereClause}
    ORDER BY created_at DESC, id DESC LIMIT ${safeLimit}`,
    actorEmail ? [actorEmail] : [],
  );
  return rows.map((row) => ({
    id: Number(row.id),
    actorEmail: row.actor_email,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    details: parseJsonColumn(row.details, "audit.details"),
    createdAt: row.created_at,
  }));
}

export function listAdminAuditLog(limit = 100) {
  return queryAdminAuditLog(limit);
}

export function listAdminAuditLogForActor(actorEmail: string, limit = 100) {
  return queryAdminAuditLog(limit, actorEmail);
}

export function contentToPlainText(nodes: EditorialContentNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === "text") {
        return node.text;
      }

      const text = contentToPlainText(node.children);
      return ["p", "h2", "h3", "h4", "li", "blockquote"].includes(node.tag)
        ? `${text}\n\n`
        : text;
    })
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

export function plainTextToContent(value: string): EditorialContentNode[] {
  return value
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((text) => ({
      type: "element",
      tag: "p",
      attributes: {},
      children: [{ type: "text", text }],
    }));
}
