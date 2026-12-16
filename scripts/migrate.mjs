import mysql from "mysql2/promise";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getMysqlConnectionOptions } from "./mysql-config.mjs";

const connection = await mysql.createConnection(getMysqlConnectionOptions());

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
