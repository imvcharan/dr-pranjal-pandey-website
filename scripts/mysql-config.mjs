import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const variableNames = [
  "MYSQL_HOST",
  "MYSQL_PORT",
  "MYSQL_DATABASE",
  "MYSQL_USER",
  "MYSQL_PASSWORD",
];
const connectionVariableNames = variableNames.slice(0, 4);

function connectionOptions(host, port, database, user, password) {
  const local = host === "127.0.0.1" || host === "localhost";
  return {
    host,
    port,
    database,
    user,
    password,
    ssl: local ? undefined : { rejectUnauthorized: true },
    allowPublicKeyRetrieval: local,
  };
}

export function getMysqlConnectionOptions() {
  const hasSeparateSettings = connectionVariableNames.some(
    (name) => process.env[name] !== undefined,
  );
  if (hasSeparateSettings) {
    const missing = variableNames.filter((name) => process.env[name] === undefined);
    if (missing.length) {
      throw new Error(`Missing MySQL environment variables: ${missing.join(", ")}.`);
    }

    const host = process.env.MYSQL_HOST.trim();
    const portText = process.env.MYSQL_PORT.trim();
    const database = process.env.MYSQL_DATABASE.trim();
    const user = process.env.MYSQL_USER.trim();
    const password = process.env.MYSQL_PASSWORD;
    const port = Number(portText);
    if (!host || !database || !user || !Number.isInteger(port) || port < 1 || port > 65_535) {
      throw new Error("MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, and MYSQL_PORT must be valid.");
    }
    return connectionOptions(host, port, database, user, password);
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set MYSQL_HOST, MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER, and MYSQL_PASSWORD.");
  }
  let url;
  try {
    url = new URL(connectionString);
  } catch (error) {
    throw new Error("DATABASE_URL is invalid.", { cause: error });
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (url.protocol !== "mysql:" || !url.hostname || !database || !url.username) {
    throw new Error("DATABASE_URL must be a complete mysql:// connection URL.");
  }
  return connectionOptions(
    url.hostname,
    Number(url.port || 3306),
    database,
    decodeURIComponent(url.username),
    decodeURIComponent(url.password),
  );
}
