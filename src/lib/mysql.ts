import mysql, { type Pool } from "mysql2/promise";

declare global {
  var editorialMysqlPool: Pool | undefined;
}

export function hasDatabaseConfiguration() {
  return Boolean(process.env.DATABASE_URL);
}

export function getMysqlPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for the superadmin dashboard.");
  }

  if (!globalThis.editorialMysqlPool) {
    const url = new URL(connectionString);
    if (url.protocol !== "mysql:") {
      throw new Error("DATABASE_URL must use the mysql:// scheme.");
    }

    globalThis.editorialMysqlPool = mysql.createPool({
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.replace(/^\//, "")),
      waitForConnections: true,
      connectionLimit: 5,
      dateStrings: true,
      timezone: "Z",
      ssl:
        url.hostname === "127.0.0.1" || url.hostname === "localhost"
          ? undefined
          : { rejectUnauthorized: true },
      allowPublicKeyRetrieval:
        url.hostname === "127.0.0.1" || url.hostname === "localhost",
    });
  }

  return globalThis.editorialMysqlPool;
}
