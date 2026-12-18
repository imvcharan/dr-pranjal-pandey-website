import type { PoolConnection } from "mysql2/promise";
import { io } from "next/cache";
import { getMysqlPool } from "@/lib/mysql";

export async function writeAdminAuditLog(
  connection: PoolConnection,
  actorEmail: string,
  action: string,
  entityType: string,
  entityId: string | null,
  details?: Record<string, string | number | boolean>,
) {
  await connection.execute(
    `INSERT INTO admin_audit_log (actor_email, action, entity_type, entity_id, details)
    VALUES (?, ?, ?, ?, ?)`,
    [actorEmail, action, entityType, entityId, details ? JSON.stringify(details) : null],
  );
}

export async function recordAdminActivity(
  actorEmail: string,
  action: string,
  entityType: string,
  entityId: string | null,
  details?: Record<string, string | number | boolean>,
) {
  await io();
  await getMysqlPool().execute(
    `INSERT INTO admin_audit_log (actor_email, action, entity_type, entity_id, details)
    VALUES (?, ?, ?, ?, ?)`,
    [actorEmail, action, entityType, entityId, details ? JSON.stringify(details) : null],
  );
}
