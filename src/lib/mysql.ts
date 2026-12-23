import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { io } from "next/cache";

declare global {
  var editorialMysqlPool: Pool | undefined;
}

const mysqlEnvironmentVariables = [
  "MYSQL_HOST",
  "MYSQL_PORT",
  "MYSQL_DATABASE",
  "MYSQL_USER",
  "MYSQL_PASSWORD",
] as const;
const mysqlConnectionEnvironmentVariables = mysqlEnvironmentVariables.slice(0, 4);

type MysqlConnectionOptions = {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  waitForConnections: boolean;
  connectionLimit: number;
  dateStrings: boolean;
  timezone: "Z";
  ssl: { rejectUnauthorized: boolean } | undefined;
  allowPublicKeyRetrieval: boolean;
};

function getMysqlConnectionOptions(): MysqlConnectionOptions | undefined {
  const hasSeparateSettings = mysqlConnectionEnvironmentVariables.some(
    (name) => process.env[name] !== undefined,
  );
  let host: string;
  let port: number;
  let database: string;
  let user: string;
  let password: string;

  if (hasSeparateSettings) {
    const missing = mysqlEnvironmentVariables.filter((name) => process.env[name] === undefined);
    if (missing.length) {
      throw new TypeError(`Missing MySQL environment variables: ${missing.join(", ")}.`);
    }
    const hostValue = process.env.MYSQL_HOST;
    const portValue = process.env.MYSQL_PORT;
    const databaseValue = process.env.MYSQL_DATABASE;
    const userValue = process.env.MYSQL_USER;
    const passwordValue = process.env.MYSQL_PASSWORD;
    if (
      hostValue === undefined ||
      portValue === undefined ||
      databaseValue === undefined ||
      userValue === undefined ||
      passwordValue === undefined
    ) {
      throw new TypeError("All five MySQL environment variables are required.");
    }
    host = hostValue.trim();
    const portText = portValue.trim();
    database = databaseValue.trim();
    user = userValue.trim();
    password = passwordValue;
    port = Number(portText);
    if (!host || !database || !user || !Number.isInteger(port) || port < 1 || port > 65_535) {
      throw new TypeError("MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, and MYSQL_PORT must be valid.");
    }
  } else {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      return undefined;
    }
    let url: URL;
    try {
      url = new URL(connectionString);
    } catch (error) {
      throw new TypeError("DATABASE_URL is invalid.", { cause: error });
    }
    if (url.protocol !== "mysql:" || !url.hostname || !url.pathname.slice(1) || !url.username) {
      throw new TypeError("DATABASE_URL must be a complete mysql:// connection URL.");
    }
    host = url.hostname;
    port = Number(url.port || 3306);
    database = decodeURIComponent(url.pathname.replace(/^\//, ""));
    user = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
  }

  const local = host === "127.0.0.1" || host === "localhost";
  return {
    host,
    port,
    database,
    user,
    password,
    waitForConnections: true,
    connectionLimit: 5,
    dateStrings: true,
    timezone: "Z",
    ssl: local ? undefined : { rejectUnauthorized: true },
    allowPublicKeyRetrieval: local,
  };
}

export function hasDatabaseConfiguration() {
  const hasSeparateSettings = mysqlConnectionEnvironmentVariables.some(
    (name) => process.env[name] !== undefined,
  );
  return hasSeparateSettings
    ? mysqlEnvironmentVariables.every((name) => process.env[name] !== undefined)
    : Boolean(process.env.DATABASE_URL);
}

export type DatabaseHealth =
  | { status: "unconfigured"; message: string }
  | { status: "invalid"; message: string }
  | { status: "unavailable"; message: string }
  | { status: "schema-missing"; message: string }
  | { status: "connected"; message: string };

export function getDatabaseFailureMessage(error: unknown): string | undefined {
  if (
    error instanceof TypeError &&
    /MYSQL_|DATABASE_URL|MySQL configuration/i.test(error.message)
  ) {
    return "MySQL configuration is incomplete or invalid.";
  }
  const code = error && typeof error === "object" && "code" in error
    ? error.code
    : undefined;
  switch (code) {
    case "ER_ACCESS_DENIED_ERROR":
      return "MySQL rejected the configured username or password.";
    case "ER_BAD_DB_ERROR":
      return "The configured MySQL database does not exist or is unavailable.";
    case "ER_NO_SUCH_TABLE":
      return "The database schema is incomplete. Run the migrations.";
    case "ER_BAD_FIELD_ERROR":
      return "The database schema is incomplete. Run the migrations.";
    case "ECONNREFUSED":
    case "ETIMEDOUT":
    case "ECONNRESET":
    case "EPIPE":
    case "PROTOCOL_CONNECTION_LOST":
    case "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR":
      return "MySQL could not be reached. Check the host, port, and database availability.";
    case "ENOTFOUND":
      return "The MySQL hostname could not be resolved.";
    case "CERT_HAS_EXPIRED":
    case "UNABLE_TO_VERIFY_LEAF_SIGNATURE":
      return "MySQL TLS verification failed. Configure a valid trusted certificate.";
    default:
      return undefined;
  }
}

export async function getDatabaseHealth(): Promise<DatabaseHealth> {
  let connectionOptions;
  try {
    connectionOptions = getMysqlConnectionOptions();
  } catch (error) {
    if (error instanceof TypeError) {
      return { status: "invalid", message: "MySQL environment variables are incomplete or invalid" };
    }
    throw error;
  }
  if (!connectionOptions) {
    return { status: "unconfigured", message: "MySQL credentials not configured" };
  }

  try {
    await io();
    const pool = getMysqlPool();
    await pool.query("SELECT 1");
    const [rows] = await pool.query<Array<RowDataPacket & { table_name: string }>>(
      `SELECT table_name FROM information_schema.tables
      WHERE table_schema = DATABASE()
      AND table_name IN (
        'editorial_entries', 'schema_migrations', 'admin_login_attempts',
        'admin_users', 'editorial_revisions', 'admin_audit_log', 'editorial_media',
        'editorial_seed_runs', 'appointments', 'appointment_request_limits'
      )`,
    );
    if (rows.length !== 10) {
      return { status: "schema-missing", message: "Database connected; setup is incomplete" };
    }
    const [migrationRows] = await pool.query<Array<RowDataPacket & { name: string }>>(
      "SELECT name FROM schema_migrations",
    );
    const appliedMigrations = new Set(migrationRows.map((row) => row.name));
    const requiredMigrations = [
      "001-editorial-entries.sql",
      "002-admin-login-attempts.sql",
      "003-draft-by-default.sql",
      "004-editorial-admin-state.sql",
      "005-admin-users.sql",
      "006-editorial-revisions.sql",
      "007-admin-audit-log.sql",
      "008-editorial-media.sql",
      "009-editorial-seed-runs.sql",
      "010-editorial-seo-fields.sql",
      "011-appointment-management.sql",
      "012-appointment-request-limits.sql",
      "013-admin-role-renaming.sql",
      "014-convert-editor-accounts-to-admin.sql",
      "015-finalize-admin-role.sql",
      "016-admin-audit-actor-index.sql",
      "017-treatment-sections.sql",
      "018-correct-back-pain-treatment-entry.sql",
      "019-remove-last-three-treatment-sections.sql",
      "020-trim-treatment-revision-sections.sql",
      "021-remove-duplicate-back-pain-treatment.sql",
      "022-treatment-page-introductions.sql",
      "023-appointment-consent-retention-and-search.sql",
      "024-appointment-contact-methods.sql",
    ];
    if (!requiredMigrations.every((name) => appliedMigrations.has(name))) {
      return { status: "schema-missing", message: "Database connected; setup is incomplete" };
    }
    return { status: "connected", message: "Database connected" };
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error
      ? error.code
      : undefined;
    if (getDatabaseFailureMessage(error)) {
      console.error("Admin database health check failed:", code ?? "invalid URL");
      return { status: "unavailable", message: "Database connection failed; check the URL, access, and TLS settings" };
    }
    throw error;
  }
}

export function getMysqlPool() {
  if (!globalThis.editorialMysqlPool) {
    const connectionOptions = getMysqlConnectionOptions();
    if (!connectionOptions) {
      throw new Error("Configure the MySQL environment variables for the superadmin dashboard.");
    }
    globalThis.editorialMysqlPool = mysql.createPool(connectionOptions);
  }

  return globalThis.editorialMysqlPool;
}
