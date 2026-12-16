import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import type { RowDataPacket } from "mysql2";
import { getMysqlPool } from "@/lib/mysql";

const windowSeconds = 15 * 60;
const maximumAttempts = 5;

function hashAddress(address: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters.");
  }
  return createHmac("sha256", secret).update(address).digest("hex");
}

export async function checkLoginRateLimit(address: string) {
  const ipHash = hashAddress(address);
  const pool = getMysqlPool();
  await pool.execute(
    "DELETE FROM admin_login_attempts WHERE updated_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)",
  );
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO admin_login_attempts (ip_hash, attempts, window_started_at)
      VALUES (?, 0, UTC_TIMESTAMP())
      ON DUPLICATE KEY UPDATE ip_hash = VALUES(ip_hash)`,
      [ipHash],
    );
    const [rows] = await connection.execute<
      Array<RowDataPacket & {
        attempts: number;
        window_started: number;
        locked_until: number | null;
        now_epoch: number;
      }>
    >(
      `SELECT attempts, UNIX_TIMESTAMP(window_started_at) AS window_started,
        UNIX_TIMESTAMP(locked_until) AS locked_until,
        UNIX_TIMESTAMP(UTC_TIMESTAMP()) AS now_epoch
      FROM admin_login_attempts WHERE ip_hash = ? FOR UPDATE`,
      [ipHash],
    );
    const row = rows[0];
    if (!row) {
      throw new Error("Login throttling row was not created.");
    }

    if (row.locked_until && row.locked_until > row.now_epoch) {
      await connection.commit();
      return {
        allowed: false,
        retryAfterSeconds: row.locked_until - row.now_epoch,
        attemptsRemaining: 0,
      };
    }

    const attempts =
      row.window_started < row.now_epoch - windowSeconds || row.locked_until
        ? 1
        : row.attempts + 1;
    await connection.execute(
      `UPDATE admin_login_attempts
      SET attempts = ?, window_started_at = IF(? = 1, UTC_TIMESTAMP(), window_started_at),
        locked_until = IF(? >= ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE), NULL)
      WHERE ip_hash = ?`,
      [attempts, attempts, attempts, maximumAttempts, ipHash],
    );
    await connection.commit();
    return {
      allowed: true,
      retryAfterSeconds: 0,
      attemptsRemaining: Math.max(0, maximumAttempts - attempts),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function recordSuccessfulLogin(address: string) {
  const ipHash = hashAddress(address);
  const connection = await getMysqlPool().getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE admin_login_attempts
      SET attempts = 0, window_started_at = UTC_TIMESTAMP(), locked_until = NULL
      WHERE ip_hash = ?`,
      [ipHash],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export function getClientAddress(headers: Headers) {
  const address =
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "";
  return isIP(address) ? address : "unknown";
}
