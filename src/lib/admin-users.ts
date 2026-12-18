import type { RowDataPacket } from "mysql2";
import { io } from "next/cache";
import { hashAdminPassword, verifyAdminPassword } from "@/lib/admin-auth";
import { writeAdminAuditLog } from "@/lib/admin-audit";
import { getMysqlPool } from "@/lib/mysql";

export type ManagedAdminUser = {
  id: string;
  email: string;
  active: boolean;
  createdAt: string;
};

export async function listManagedAdminUsers(): Promise<ManagedAdminUser[]> {
  await io();
  const [rows] = await getMysqlPool().query<Array<RowDataPacket & {
    id: string;
    email: string;
    active: number | boolean;
    created_at: string;
  }>>(
    `SELECT id, email, active,
      DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
    FROM admin_users ORDER BY created_at DESC`,
  );
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    active: Boolean(row.active),
    createdAt: row.created_at,
  }));
}

export async function createManagedAdminUser(
  email: string,
  password: string,
  actorEmail: string,
) {
  const id = crypto.randomUUID();
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO admin_users (id, email, email_normalized, password_hash)
      VALUES (?, ?, ?, ?)`,
      [id, email, email.toLowerCase(), hashAdminPassword(password)],
    );
    await writeAdminAuditLog(connection, actorEmail, "USER_CREATED", "ADMIN_USER", id, { email });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateManagedAdminUser(
  id: string,
  changes: { active?: boolean; password?: string },
  actorEmail: string,
): Promise<boolean> {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<Array<RowDataPacket & { id: string }>>(
      "SELECT id FROM admin_users WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!rows[0]) {
      await connection.rollback();
      return false;
    }
    if (changes.password) {
      await connection.execute(
        "UPDATE admin_users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?",
        [hashAdminPassword(changes.password), id],
      );
      await writeAdminAuditLog(connection, actorEmail, "USER_PASSWORD_RESET", "ADMIN_USER", id);
    } else if (changes.active !== undefined) {
      await connection.execute(
        "UPDATE admin_users SET active = ?, session_version = session_version + 1 WHERE id = ?",
        [changes.active, id],
      );
      await writeAdminAuditLog(
        connection,
        actorEmail,
        changes.active ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        "ADMIN_USER",
        id,
      );
    }
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function changeOwnAdminPassword(
  id: string,
  currentPassword: string,
  newPassword: string,
  actorEmail: string,
): Promise<"updated" | "invalid-password" | "unavailable"> {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<Array<RowDataPacket & {
      password_hash: string;
      active: number | boolean;
    }>>(
      "SELECT password_hash, active FROM admin_users WHERE id = ? FOR UPDATE",
      [id],
    );
    const user = rows[0];
    if (!user?.active) {
      await connection.rollback();
      return "unavailable";
    }
    if (!verifyAdminPassword(currentPassword, user.password_hash)) {
      await connection.rollback();
      return "invalid-password";
    }
    await connection.execute(
      "UPDATE admin_users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?",
      [hashAdminPassword(newPassword), id],
    );
    await writeAdminAuditLog(
      connection,
      actorEmail,
      "USER_PASSWORD_CHANGED",
      "ADMIN_USER",
      id,
    );
    await connection.commit();
    return "updated";
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
