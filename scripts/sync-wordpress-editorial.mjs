import nextEnv from "@next/env";
import mysql from "mysql2/promise";
import { isDeepStrictEqual } from "node:util";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getMysqlConnectionOptions } from "./mysql-config.mjs";

nextEnv.loadEnvConfig(process.cwd());

const source = JSON.parse(
  await readFile(resolve("src/data/wordpress-content.json"), "utf8"),
);
const sourceEntries = [
  ...source.posts.map((entry) => ({ ...entry, type: "POST" })),
  ...source.treatments.map((entry) => ({ ...entry, type: "TREATMENT" })),
];
const connection = await mysql.createConnection({
  ...getMysqlConnectionOptions(),
  dateStrings: true,
});

function parseJson(value) {
  if (value === null || typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error("Cannot sync WordPress content because stored editorial JSON is invalid.", {
      cause: error,
    });
  }
}

function normalizeDateTime(value) {
  if (value === null || value === undefined) {
    return null;
  }
  return String(value).replace("T", " ").replace(/Z$/, "");
}

try {
  await connection.beginTransaction();
  try {
    const [rows] = await connection.query(
      `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
        DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
        DATE_FORMAT(published_at_utc, '%Y-%m-%d %H:%i:%s') AS published_at_utc,
        publication_timezone, category, excerpt, featured_image, content, published
      FROM editorial_entries
      WHERE deleted_at IS NULL
      FOR UPDATE`,
    );
    const rowsBySlug = new Map(rows.map((row) => [row.slug, row]));
    const sourceSlugs = new Set(sourceEntries.map((entry) => entry.slug));
    const missing = sourceEntries.filter((entry) => !rowsBySlug.has(entry.slug));
    const unexpected = rows.filter((row) => !sourceSlugs.has(row.slug));
    if (missing.length || unexpected.length) {
      throw new Error(
        `WordPress sync requires an exact editorial inventory; missing: ${
          missing.map((entry) => entry.slug).join(", ") || "none"
        }; unexpected: ${unexpected.map((row) => row.slug).join(", ") || "none"}.`,
      );
    }

    let updated = 0;
    for (const entry of sourceEntries) {
      const current = rowsBySlug.get(entry.slug);
      const featuredImage = entry.featuredImage
        ? JSON.stringify(entry.featuredImage)
        : null;
      const content = JSON.stringify(entry.content);
      const publishedAtUtc = normalizeDateTime(entry.publishedAtUtc);
      const changed =
        current.title !== entry.title ||
        current.seo_title !== (entry.seoTitle || null) ||
        current.meta_description !== (entry.metaDescription || null) ||
        current.published_on !== entry.date ||
        normalizeDateTime(current.published_at_utc) !== publishedAtUtc ||
        current.category !== (entry.category ?? null) ||
        current.excerpt !== entry.excerpt ||
        !isDeepStrictEqual(parseJson(current.featured_image), entry.featuredImage) ||
        !isDeepStrictEqual(parseJson(current.content), entry.content);

      if (!changed) {
        continue;
      }

      const snapshot = {
        type: current.type === "POST" ? "post" : "treatment",
        slug: current.slug,
        title: current.title,
        ...(current.seo_title ? { seoTitle: current.seo_title } : {}),
        ...(current.meta_description
          ? { metaDescription: current.meta_description }
          : {}),
        ...(current.focus_keyword ? { focusKeyword: current.focus_keyword } : {}),
        date: current.published_on,
        publishedAtUtc: current.published_at_utc || `${current.published_on} 00:00:00`,
        publicationTimezone: current.publication_timezone || "Asia/Kolkata",
        category: current.category,
        excerpt: current.excerpt,
        featuredImage: parseJson(current.featured_image),
        content: parseJson(current.content),
        published: Boolean(current.published),
      };
      await connection.execute(
        `INSERT INTO editorial_revisions (entry_id, revision_type, snapshot, actor_email)
        VALUES (?, 'UPDATE', ?, 'system:wordpress-source-sync')`,
        [current.id, JSON.stringify(snapshot)],
      );
      await connection.execute(
        `UPDATE editorial_entries
        SET title = ?, seo_title = ?, meta_description = ?, published_on = ?,
          published_at_utc = ?, category = ?, excerpt = ?, featured_image = ?, content = ?
        WHERE id = ?`,
        [
          entry.title,
          entry.seoTitle || null,
          entry.metaDescription || null,
          entry.date,
          publishedAtUtc,
          entry.category ?? null,
          entry.excerpt,
          featuredImage,
          content,
          current.id,
        ],
      );
      updated += 1;
    }

    await connection.commit();
    console.log(
      `WordPress editorial sync complete: ${updated} entries updated, ${
        sourceEntries.length - updated
      } already current. Previous content is available in revision history.`,
    );
  } catch (error) {
    await connection.rollback();
    throw error;
  }
} finally {
  await connection.end();
}
