import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import {
  canChangeAppointmentStatus,
  getAppointmentSearchPattern,
  isFutureClinicTime,
  type AppointmentStatus,
  type ContactMethod,
  type ConsultationMode,
  contactMethodOptions,
  type NormalizedAppointmentRequest,
  type NormalizedAppointmentUpdate,
} from "@/lib/appointment-workflows.mjs";
import { getMysqlPool } from "@/lib/mysql";
import { writeAdminAuditLog } from "@/lib/admin-audit";
import {
  appointmentPrivacyNoticeVersion,
  appointmentRequestRetentionDays,
} from "@/lib/appointment-privacy";

export type AppointmentRecord = {
  id: string;
  patientName: string;
  phone: string;
  email: string | null;
  contactMethods: ContactMethod[];
  consultationMode: ConsultationMode;
  requestedDate: string;
  requestedTime: string;
  scheduledDate: string | null;
  scheduledTime: string | null;
  status: AppointmentStatus;
  contactConsentAt: string | null;
  contactConsentNoticeVersion: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AppointmentFilters = {
  query: string;
  status?: AppointmentStatus;
  page: number;
  pageSize: number;
};

export type AppointmentCounts = Record<AppointmentStatus, number>;

type AppointmentRow = RowDataPacket & {
  id: string;
  patient_name: string;
  phone: string;
  email: string | null;
  contact_methods: string | null;
  consultation_mode: ConsultationMode;
  requested_date: string;
  requested_time: string;
  scheduled_date: string | null;
  scheduled_time: string | null;
  status: AppointmentStatus;
  contact_consent_at: string | null;
  contact_consent_notice_version: string | null;
  created_at: string;
  updated_at: string;
};

export class AppointmentUpdateError extends Error {
  constructor(readonly kind: "not_found" | "invalid_transition" | "invalid_schedule") {
    super(
      kind === "not_found"
        ? "This appointment request no longer exists."
        : kind === "invalid_transition"
          ? "That status change is not allowed. Reload the page and try again."
          : "A past appointment time can only be kept when it is already confirmed.",
    );
  }
}

function mapAppointment(row: AppointmentRow): AppointmentRecord {
  return {
    id: row.id,
    patientName: row.patient_name,
    phone: row.phone,
    email: row.email,
    contactMethods: contactMethodOptions.filter((method) =>
      (row.contact_methods ?? "").split(",").includes(method),
    ),
    consultationMode: row.consultation_mode,
    requestedDate: row.requested_date,
    requestedTime: row.requested_time,
    scheduledDate: row.scheduled_date,
    scheduledTime: row.scheduled_time,
    status: row.status,
    contactConsentAt: row.contact_consent_at,
    contactConsentNoticeVersion: row.contact_consent_notice_version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createAppointmentRequest(
  request: NormalizedAppointmentRequest,
  requesterIpHash: string,
): Promise<string | false> {
  const pool = getMysqlPool();
  await pool.execute(
    `DELETE FROM appointment_request_limits
    WHERE updated_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)`,
  );
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO appointment_request_limits (ip_hash, request_count, window_started_at)
      VALUES (?, 0, UTC_TIMESTAMP())
      ON DUPLICATE KEY UPDATE ip_hash = VALUES(ip_hash)`,
      [requesterIpHash],
    );
    const [limitRows] = await connection.execute<Array<RowDataPacket & {
      request_count: number;
      window_expired: number;
    }>>(
      `SELECT request_count,
        (window_started_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)) AS window_expired
      FROM appointment_request_limits WHERE ip_hash = ? FOR UPDATE`,
      [requesterIpHash],
    );
    const limit = limitRows[0];
    if (!limit) {
      throw new Error("Appointment request rate-limit row was not created.");
    }
    if (Number(limit.window_expired) === 0 && Number(limit.request_count) >= 3) {
      await connection.commit();
      return false;
    }
    await connection.execute(
      `UPDATE appointment_request_limits
      SET request_count = IF(?, 1, request_count + 1),
        window_started_at = IF(?, UTC_TIMESTAMP(), window_started_at)
      WHERE ip_hash = ?`,
      [Number(limit.window_expired), Number(limit.window_expired), requesterIpHash],
    );
    const id = randomUUID();
    await connection.execute(
      `INSERT INTO appointments
        (id, patient_name, phone, email, contact_methods, consultation_mode, requested_date,
          requested_time, requester_ip_hash, contact_consent_at,
          contact_consent_notice_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), ?)`,
      [
        id,
        request.patientName,
        request.phone,
        request.email,
        request.contactMethods.join(","),
        request.consultationMode,
        request.preferredDate,
        `${request.preferredTime}:00`,
        requesterIpHash,
        appointmentPrivacyNoticeVersion,
      ],
    );
    await connection.commit();
    return id;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getAppointmentUpdateState(id: string) {
  const [rows] = await getMysqlPool().execute<Array<RowDataPacket & {
    status: AppointmentStatus;
    scheduled_date: string | null;
    scheduled_time: string | null;
  }>>(
    `SELECT status,
      DATE_FORMAT(scheduled_date, '%Y-%m-%d') AS scheduled_date,
      TIME_FORMAT(scheduled_time, '%H:%i') AS scheduled_time
    FROM appointments WHERE id = ? LIMIT 1`,
    [id],
  );
  const appointment = rows[0];
  return appointment
    ? {
        status: appointment.status,
        scheduledDate: appointment.scheduled_date,
        scheduledTime: appointment.scheduled_time,
      }
    : undefined;
}

export async function countPendingAppointments() {
  const [rows] = await getMysqlPool().query<Array<RowDataPacket & { total: number }>>(
    "SELECT COUNT(*) AS total FROM appointments WHERE status = 'PENDING'",
  );
  return Number(rows[0]?.total ?? 0);
}

export async function listAppointments(filters: AppointmentFilters) {
  const conditions: string[] = [];
  const values: string[] = [];
  const query = filters.query.trim();
  if (query) {
    conditions.push(
      "(patient_name LIKE ? ESCAPE '\\\\' OR phone LIKE ? ESCAPE '\\\\' OR email LIKE ? ESCAPE '\\\\')",
    );
    const search = getAppointmentSearchPattern(query);
    const phoneSearch = getAppointmentSearchPattern(query.replace(/[\s().-]/g, ""));
    values.push(search, phoneSearch, search);
  }
  if (filters.status) {
    conditions.push("status = ?");
    values.push(filters.status);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const pool = getMysqlPool();
  const [countRows] = await pool.execute<Array<RowDataPacket & { total: number }>>(
    `SELECT COUNT(*) AS total FROM appointments ${where}`,
    values,
  );
  const [statusRows] = await pool.query<Array<RowDataPacket & {
    status: AppointmentStatus;
    total: number;
  }>>(
    `SELECT status, COUNT(*) AS total FROM appointments GROUP BY status`,
  );
  const counts: AppointmentCounts = {
    PENDING: 0,
    CONTACTED: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };
  for (const row of statusRows) {
    counts[row.status] = Number(row.total);
  }
  const offset = (filters.page - 1) * filters.pageSize;
  const [rows] = await pool.execute<AppointmentRow[]>(
    `SELECT id, patient_name, phone, email, contact_methods, consultation_mode,
      DATE_FORMAT(requested_date, '%Y-%m-%d') AS requested_date,
      TIME_FORMAT(requested_time, '%H:%i') AS requested_time,
      DATE_FORMAT(scheduled_date, '%Y-%m-%d') AS scheduled_date,
      TIME_FORMAT(scheduled_time, '%H:%i') AS scheduled_time,
      status,
      DATE_FORMAT(contact_consent_at, '%Y-%m-%dT%H:%i:%sZ') AS contact_consent_at,
      contact_consent_notice_version,
      DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at,
      DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
    FROM appointments ${where}
    ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...values, filters.pageSize, offset],
  );
  return {
    appointments: rows.map(mapAppointment),
    totalFiltered: Number(countRows[0]?.total ?? 0),
    counts,
  };
}

export async function countExpiredClosedAppointments() {
  const [rows] = await getMysqlPool().query<Array<RowDataPacket & { total: number }>>(
    `SELECT COUNT(*) AS total FROM appointments
    WHERE status IN ('COMPLETED', 'CANCELLED')
      AND COALESCE(closed_at, updated_at) <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ${appointmentRequestRetentionDays} DAY)`,
  );
  return Number(rows[0]?.total ?? 0);
}

export async function purgeExpiredClosedAppointments(actorEmail: string) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `DELETE FROM appointment_request_limits
      WHERE updated_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)`,
    );
    await connection.execute(
      `UPDATE appointments SET closed_at = updated_at
      WHERE closed_at IS NULL AND status IN ('COMPLETED', 'CANCELLED')`,
    );
    let deletedCount = 0;
    while (true) {
      const [rows] = await connection.execute<Array<RowDataPacket & { id: string }>>(
        `SELECT id FROM appointments
        WHERE status IN ('COMPLETED', 'CANCELLED')
          AND closed_at <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ${appointmentRequestRetentionDays} DAY)
        ORDER BY closed_at, id
        LIMIT 500
        FOR UPDATE`,
      );
      const ids = rows.map((row) => row.id);
      if (!ids.length) {
        break;
      }

      const placeholders = ids.map(() => "?").join(", ");
      await connection.execute(
        `DELETE FROM admin_audit_log
        WHERE entity_type = 'APPOINTMENT' AND entity_id IN (${placeholders})`,
        ids,
      );
      const [result] = await connection.execute<ResultSetHeader>(
        `DELETE FROM appointments WHERE id IN (${placeholders})`,
        ids,
      );
      deletedCount += Number(result.affectedRows);
    }

    if (deletedCount > 0) {
      await writeAdminAuditLog(
        connection,
        actorEmail,
        "APPOINTMENTS_PURGED",
        "APPOINTMENT",
        null,
        { deletedCount, retentionDays: appointmentRequestRetentionDays },
      );
    }
    await connection.commit();
    return deletedCount;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateAppointment(
  id: string,
  update: NormalizedAppointmentUpdate,
  actorEmail: string,
) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<Array<RowDataPacket & {
      status: AppointmentStatus;
      consultation_mode: ConsultationMode;
      scheduled_date: string | null;
      scheduled_time: string | null;
    }>>(
      `SELECT status, consultation_mode,
        DATE_FORMAT(scheduled_date, '%Y-%m-%d') AS scheduled_date,
        TIME_FORMAT(scheduled_time, '%H:%i') AS scheduled_time
      FROM appointments WHERE id = ? FOR UPDATE`,
      [id],
    );
    const current = rows[0];
    if (!current) {
      throw new AppointmentUpdateError("not_found");
    }
    if (!canChangeAppointmentStatus(current.status, update.status)) {
      throw new AppointmentUpdateError("invalid_transition");
    }

    const scheduledDate = update.status === "CONFIRMED"
      ? update.scheduledDate
      : update.status === "PENDING" || update.status === "CONTACTED"
        ? null
        : current.scheduled_date;
    const scheduledTime = update.status === "CONFIRMED"
      ? update.scheduledTime
      : update.status === "PENDING" || update.status === "CONTACTED"
        ? null
        : current.scheduled_time;
    if (
      update.status === "CONFIRMED" &&
      (!scheduledDate || !scheduledTime)
    ) {
      throw new Error("Confirmed appointments require a scheduled date and time.");
    }
    if (
      update.status === "CONFIRMED" &&
      scheduledDate &&
      scheduledTime &&
      !isFutureClinicTime(scheduledDate, scheduledTime) &&
      !(
        current.status === "CONFIRMED" &&
        current.scheduled_date === scheduledDate &&
        current.scheduled_time === scheduledTime
      )
    ) {
      throw new AppointmentUpdateError("invalid_schedule");
    }

    await connection.execute(
      `UPDATE appointments
      SET status = ?, consultation_mode = ?, scheduled_date = ?, scheduled_time = ?,
        closed_at = CASE
          WHEN ? IN ('COMPLETED', 'CANCELLED') THEN COALESCE(closed_at, UTC_TIMESTAMP())
          ELSE NULL
        END
      WHERE id = ?`,
      [
        update.status,
        update.consultationMode,
        scheduledDate,
        scheduledTime,
        update.status,
        id,
      ],
    );
    await connection.execute(
      `INSERT INTO admin_audit_log (actor_email, action, entity_type, entity_id, details)
      VALUES (?, 'APPOINTMENT_UPDATED', 'APPOINTMENT', ?, ?)`,
      [
        actorEmail,
        id,
        JSON.stringify({
          fromStatus: current.status,
          toStatus: update.status,
          fromMode: current.consultation_mode,
          toMode: update.consultationMode,
          scheduledDate,
          scheduledTime,
        }),
      ],
    );
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
