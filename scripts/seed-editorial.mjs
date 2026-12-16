import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { getMysqlConnectionOptions } from "./mysql-config.mjs";

const source = JSON.parse(
  await readFile(resolve("src/data/wordpress-content.json"), "utf8"),
);
const connection = await mysql.createConnection({
  ...getMysqlConnectionOptions(),
  dateStrings: true,
});

try {
  await connection.beginTransaction();
  try {
    const [runs] = await connection.execute(
      "SELECT seed_key FROM editorial_seed_runs WHERE seed_key = ? FOR UPDATE",
      ["wordpress-content-v1"],
    );
    const force = process.argv.includes("--force");
    if (runs.length > 0 && !force) {
      await connection.commit();
      console.log("Editorial seed already completed; use --force to add missing starter entries.");
    } else {
      const [[count]] = await connection.query(
        "SELECT COUNT(*) AS total FROM editorial_entries",
      );
      if (Number(count.total) > 0 && !force) {
        await connection.execute(
          `INSERT INTO editorial_seed_runs (seed_key, result, inserted_count)
          VALUES (?, 'SKIPPED_EXISTING', 0)`,
          ["wordpress-content-v1"],
        );
        await connection.commit();
        console.log("Editorial seed skipped because the database already contains content.");
      } else {
        let inserted = 0;
        for (const [type, entries] of [
          ["POST", source.posts],
          ["TREATMENT", source.treatments],
        ]) {
          for (const entry of entries) {
            const [existing] = await connection.execute(
              "SELECT id FROM editorial_entries WHERE slug = ? LIMIT 1",
              [entry.slug],
            );
            if (existing.length > 0) {
              continue;
            }

            await connection.execute(
              `INSERT INTO editorial_entries
                (id, type, slug, title, published_on, category, excerpt, featured_image, content, published)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
              [
                randomUUID(),
                type,
                entry.slug,
                entry.title,
                entry.date,
                type === "POST" ? entry.category : null,
                entry.excerpt,
                JSON.stringify(entry.featuredImage),
                JSON.stringify(entry.content),
              ],
            );
            inserted += 1;
          }
        }
        await connection.execute(
          `INSERT INTO editorial_seed_runs (seed_key, result, inserted_count)
          VALUES (?, 'SEEDED', ?)
          ON DUPLICATE KEY UPDATE result = 'SEEDED', inserted_count = VALUES(inserted_count),
            completed_at = CURRENT_TIMESTAMP`,
          ["wordpress-content-v1", inserted],
        );
        await connection.commit();
        console.log(`Editorial seed complete: ${inserted} new records added; existing records unchanged.`);
      }
    }
  } catch (error) {
    await connection.rollback();
    throw error;
  }
} finally {
  await connection.end();
}
