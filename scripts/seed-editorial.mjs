import nextEnv from "@next/env";
import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";

nextEnv.loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required. Copy .env.example to .env.local first.");
}

const source = JSON.parse(
  await readFile(resolve("src/data/wordpress-content.json"), "utf8"),
);
const url = new URL(connectionString);
const connection = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: decodeURIComponent(url.pathname.replace(/^\//, "")),
  dateStrings: true,
  ssl: url.hostname === "127.0.0.1" || url.hostname === "localhost"
    ? undefined
    : { rejectUnauthorized: true },
  allowPublicKeyRetrieval:
    url.hostname === "127.0.0.1" || url.hostname === "localhost",
});

try {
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
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)
        `,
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
  console.log(`Editorial seed complete: ${inserted} new records added; existing records unchanged.`);
} finally {
  await connection.end();
}
