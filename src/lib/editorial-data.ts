import type { RowDataPacket } from "mysql2";
import { io } from "next/cache";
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
import { getMysqlPool, hasDatabaseConfiguration } from "@/lib/mysql";

type EditorialRow = RowDataPacket & {
  id: string;
  type: "POST" | "TREATMENT";
  slug: string;
  title: string;
  published_on: string;
  category: string | null;
  excerpt: string;
  featured_image: unknown;
  content: unknown;
  published: number | boolean;
  updated_at: string;
  scheduled?: number | boolean;
};

export type EditorialSummary =
  | (Omit<BlogPost, "content"> & { isScheduled?: boolean })
  | (Omit<TreatmentEntry, "content"> & { isScheduled?: boolean });

export type EditorialAdminFilters = {
  query?: string;
  type?: "post" | "treatment";
  status?: "published" | "scheduled" | "draft";
  page: number;
  pageSize: number;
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

function mapEditorialRow(row: EditorialRow): EditorialEntry {
  const isPost = row.type === "POST";
  const rawContent = parseJsonColumn(row.content, "content");
  if (!Array.isArray(rawContent)) {
    throw new Error(`Invalid editorial entry "${row.slug}": content must be a list.`);
  }

  const entry = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    date: row.published_on.slice(0, 10),
    excerpt: row.excerpt,
    featuredImage: parseEditorialImage(
      parseJsonColumn(row.featured_image, "featured_image"),
      `editorial_entries.${row.slug}.featured_image`,
    ),
    content: rawContent.map((node, index) =>
      parseEditorialContentNode(node, `editorial_entries.${row.slug}.content[${index}]`),
    ),
    published: Boolean(row.published),
    updatedAt: row.updated_at,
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
    date: row.published_on.slice(0, 10),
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

export async function listPublicEditorialEntries(): Promise<EditorialSummary[]> {
  if (!hasDatabaseConfiguration()) {
    return editorialEntries.map(mapImportedSummary);
  }

  await io();
  const [rows] = await getMysqlPool().query<EditorialRow[]>(
    `SELECT id, type, slug, title, DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      category, excerpt, featured_image, published,
      (published = TRUE AND published_on > UTC_DATE()) AS scheduled,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries
    WHERE published = TRUE AND published_on <= UTC_DATE()
    ORDER BY published_on DESC, title ASC`,
  );
  return rows.map(mapEditorialSummary);
}

export async function listAdminEditorialEntries(
  filters: EditorialAdminFilters,
): Promise<EditorialAdminPage> {
  if (!hasDatabaseConfiguration()) {
    const allEntries = editorialEntries.map(mapImportedSummary);
    return {
      entries: allEntries,
      totalFiltered: allEntries.length,
      totalEntries: allEntries.length,
      totalPosts: blogPosts.length,
      totalTreatments: treatments.length,
      totalPublished: allEntries.length,
      totalDrafts: 0,
      totalScheduled: 0,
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
    conditions.push("published = TRUE AND published_on > UTC_DATE()");
  } else if (filters.status === "published") {
    conditions.push("published = TRUE AND published_on <= UTC_DATE()");
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (filters.page - 1) * filters.pageSize;

  await io();
  const pool = getMysqlPool();
  const [[counts]] = await pool.query<Array<RowDataPacket & {
    total_entries: number;
    total_posts: number;
    total_treatments: number;
    total_published: number;
    total_drafts: number;
    total_scheduled: number;
  }>>(
    `SELECT COUNT(*) AS total_entries,
      SUM(type = 'POST') AS total_posts,
      SUM(type = 'TREATMENT') AS total_treatments,
      SUM(published = TRUE AND published_on <= UTC_DATE()) AS total_published,
      SUM(published = FALSE) AS total_drafts,
      SUM(published = TRUE AND published_on > UTC_DATE()) AS total_scheduled
    FROM editorial_entries`,
  );
  const [[filtered]] = await pool.query<Array<RowDataPacket & { total_filtered: number }>>(
    `SELECT COUNT(*) AS total_filtered FROM editorial_entries ${where}`,
    values,
  );
  const [rows] = await pool.execute<EditorialRow[]>(
    `SELECT id, type, slug, title, DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      category, excerpt, featured_image, published,
      (published = TRUE AND published_on > UTC_DATE()) AS scheduled,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries ${where}
    ORDER BY published_on DESC, title ASC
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
  };
}

export async function findPublishedEntryBySlug(
  slug: string,
): Promise<EditorialEntry | undefined> {
  if (!hasDatabaseConfiguration()) {
    return editorialEntries.find((entry) => entry.slug === slug);
  }

  await io();
  const [rows] = await getMysqlPool().execute<EditorialRow[]>(
    `SELECT id, type, slug, title, DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      category, excerpt, featured_image, content, published,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries
    WHERE slug = ? AND published = TRUE AND published_on <= UTC_DATE()
    LIMIT 1`,
    [slug],
  );
  return rows[0] ? mapEditorialRow(rows[0]) : undefined;
}

export async function findEntryById(id: string): Promise<EditorialEntry | undefined> {
  await io();
  const [rows] = await getMysqlPool().execute<EditorialRow[]>(
    `SELECT id, type, slug, title, DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
      category, excerpt, featured_image, content, published,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM editorial_entries WHERE id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? mapEditorialRow(rows[0]) : undefined;
}

export async function createEditorialEntry(entry: {
  type: "post" | "treatment";
  slug: string;
  title: string;
  date: string;
  category: string | null;
  excerpt: string;
  featuredImage: EditorialEntry["featuredImage"];
  content: EditorialContentNode[];
  published: boolean;
}) {
  const id = crypto.randomUUID();
  await getMysqlPool().execute(
    `INSERT INTO editorial_entries
      (id, type, slug, title, published_on, category, excerpt, featured_image, content, published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      entry.type === "post" ? "POST" : "TREATMENT",
      entry.slug,
      entry.title,
      entry.date,
      entry.category,
      entry.excerpt,
      entry.featuredImage ? JSON.stringify(entry.featuredImage) : null,
      JSON.stringify(entry.content),
      entry.published,
    ],
  );
  return id;
}

export async function updateEditorialEntry(
  id: string,
  entry: {
    type: "post" | "treatment";
    slug: string;
    title: string;
    date: string;
    category: string | null;
    excerpt: string;
    featuredImage: EditorialEntry["featuredImage"];
    content: EditorialContentNode[];
    published: boolean;
  },
) {
  await getMysqlPool().execute(
    `UPDATE editorial_entries
    SET type = ?, slug = ?, title = ?, published_on = ?, category = ?, excerpt = ?, featured_image = ?, content = ?, published = ?
    WHERE id = ?`,
    [
      entry.type === "post" ? "POST" : "TREATMENT",
      entry.slug,
      entry.title,
      entry.date,
      entry.category,
      entry.excerpt,
      entry.featuredImage ? JSON.stringify(entry.featuredImage) : null,
      JSON.stringify(entry.content),
      entry.published,
      id,
    ],
  );
}

export async function setEditorialEntryPublished(id: string, published: boolean) {
  await getMysqlPool().execute(
    "UPDATE editorial_entries SET published = ? WHERE id = ?",
    [published, id],
  );
}

export async function deleteEditorialEntry(id: string) {
  await getMysqlPool().execute("DELETE FROM editorial_entries WHERE id = ?", [id]);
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
