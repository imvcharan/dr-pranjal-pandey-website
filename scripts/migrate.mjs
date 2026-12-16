import nextEnv from "@next/env";
import mysql from "mysql2/promise";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

nextEnv.loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required. Copy .env.example to .env.local first.");
}

const url = new URL(connectionString);
const local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
const connection = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: decodeURIComponent(url.pathname.replace(/^\//, "")),
  ssl: local ? undefined : { rejectUnauthorized: true },
  allowPublicKeyRetrieval: local,
});

try {
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(191) NOT NULL PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const migrationDirectory = resolve("database/migrations");
  const migrations = (await readdir(migrationDirectory))
    .filter((name) => /^\d{3}-.*\.sql$/.test(name))
    .sort();

  for (const name of migrations) {
    const [existing] = await connection.execute(
      "SELECT name FROM schema_migrations WHERE name = ?",
      [name],
    );
    if (existing.length > 0) {
      continue;
    }

    const sql = await readFile(resolve(migrationDirectory, name), "utf8");
    await connection.beginTransaction();
    try {
      await connection.query(sql);
      await connection.execute("INSERT INTO schema_migrations (name) VALUES (?)", [name]);
      await connection.commit();
      console.log(`Applied migration ${name}`);
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  }
} finally {
  await connection.end();
}
