import Link from "next/link";
import type { AppointmentStatus, ContactMethod } from "@/lib/appointment-workflows.mjs";
import {
  countExpiredClosedAppointments,
  listAppointments,
  type AppointmentFilters,
} from "@/lib/appointment-data";
import { requireAdmin } from "@/lib/admin-auth";
import { getDatabaseFailureMessage, getDatabaseHealth } from "@/lib/mysql";
import { AppointmentManagementForm } from "@/app/admin/appointment-management-form";
import { AppointmentRetentionCleanup } from "@/app/admin/appointment-retention-cleanup";
import { appointmentRequestRetentionDays } from "@/lib/appointment-privacy";
import { stripFullStopsFromHeading } from "@/lib/heading-text";
import styles from "./appointments.module.scss";

export const instant = false;

const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: "New request",
  CONTACTED: "Contacted",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const statusClasses: Record<AppointmentStatus, string> = {
  PENDING: styles.statusPENDING,
  CONTACTED: styles.statusCONTACTED,
  CONFIRMED: styles.statusCONFIRMED,
  COMPLETED: styles.statusCOMPLETED,
  CANCELLED: styles.statusCANCELLED,
};

const contactMethodLabels: Record<ContactMethod, string> = {
  EMAIL: "Email",
  CALL: "Call",
  SMS: "SMS",
  WHATSAPP: "WhatsApp",
};

function singleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function isAppointmentStatus(value: string): value is AppointmentStatus {
  return ["PENDING", "CONTACTED", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(value);
}

function formatClinicDateTime(date: string, time: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${date}T${time}:00+05:30`));
}

function formatCreatedAt(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export default async function AdminAppointmentsPage({
  searchParams,
}: PageProps<"/admin/appointments">) {
  await requireAdmin();
  const database = await getDatabaseHealth();
  if (database.status !== "connected") {
    return (
      <main className={styles.page}>
        <p className={styles.eyebrow}>Appointment management unavailable</p>
        <h1>Database setup required</h1>
        <p>{database.message}. Configure MySQL and run the database migrations to manage appointments.</p>
      </main>
    );
  }

  const params = await searchParams;
  const retentionNotice = singleParam(params.retention);
  const deletedCount = Number.parseInt(singleParam(params.deleted), 10);
  const query = singleParam(params.q).trim().slice(0, 100);
  const rawStatus = singleParam(params.status);
  const status = isAppointmentStatus(rawStatus) ? rawStatus : undefined;
  const requestedPage = Number.parseInt(singleParam(params.page), 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, 10_000)
    : 1;
  const filters: AppointmentFilters = { query, status, page, pageSize: 20 };
  let results: Awaited<ReturnType<typeof listAppointments>>;
  let expiredCount: number;
  try {
    [results, expiredCount] = await Promise.all([
      listAppointments(filters),
      countExpiredClosedAppointments(),
    ]);
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (!databaseMessage) {
      throw error;
    }
    const code = error && typeof error === "object" && "code" in error
      ? error.code
      : "unknown database error";
    console.error("Admin appointment dashboard database failure:", code, databaseMessage);
    return (
      <main className={styles.page}>
        <p className={styles.eyebrow}>Appointment management unavailable</p>
        <h1>Could not load appointment requests</h1>
        <p>{databaseMessage} Check the server logs for details, then retry.</p>
      </main>
    );
  }
  const totalPages = Math.max(1, Math.ceil(results.totalFiltered / filters.pageSize));
  const currentPage = Math.min(page, totalPages);
  const appointments = currentPage === page
    ? results.appointments
    : (await listAppointments({ ...filters, page: currentPage })).appointments;
  const pageHref = (nextPage: number) => {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (status) search.set("status", status);
    search.set("page", String(nextPage));
    return `/admin/appointments?${search.toString()}`;
  };
  const counts = results.counts;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Clinic operations</p>
          <h1>Appointments</h1>
          <p>Review requests, contact patients and confirm a mutually agreed time.</p>
        </div>
        <Link className={styles.publicLink} href="/appointments" target="_blank">
          Open booking form <span aria-hidden="true">↗</span>
        </Link>
      </header>

      {retentionNotice === "complete" ? (
        <p className={styles.retentionNotice} role="status">
          Retention cleanup complete. {Number.isSafeInteger(deletedCount) ? deletedCount : 0}{" "}
          expired {deletedCount === 1 ? "request was" : "requests were"} permanently deleted.
        </p>
      ) : retentionNotice === "failed" ? (
        <p className={styles.retentionError} role="alert">
          Cleanup could not be completed. No requests were intentionally removed; check the server logs and try again.
        </p>
      ) : null}
      <section className={styles.retentionPanel} aria-label="Appointment data retention">
        <div>
          <strong>Retention policy</strong>
          <p>
            Completed or cancelled requests are permanently deleted {appointmentRequestRetentionDays} days
            after closure. Open requests are not affected.
          </p>
        </div>
        <AppointmentRetentionCleanup expiredCount={expiredCount} />
      </section>

      <section className={styles.stats} aria-label="Appointment request totals">
        <div><span>New requests</span><strong>{counts.PENDING}</strong></div>
        <div><span>Contacted</span><strong>{counts.CONTACTED}</strong></div>
        <div><span>Confirmed</span><strong>{counts.CONFIRMED}</strong></div>
        <div><span>Completed</span><strong>{counts.COMPLETED}</strong></div>
        <div><span>Cancelled</span><strong>{counts.CANCELLED}</strong></div>
      </section>

      <section className={styles.panel} aria-labelledby="appointments-list-title">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>Request inbox</p>
            <h2 id="appointments-list-title">Patient requests</h2>
          </div>
          <span>{results.totalFiltered} {results.totalFiltered === 1 ? "request" : "requests"}</span>
        </div>
        <form className={styles.filters} method="get" action="/admin/appointments">
          <label>
            <span>Search requests</span>
            <input
              type="search"
              name="q"
              defaultValue={query}
              maxLength={100}
              placeholder="Prefix of name, phone or email"
            />
          </label>
          <label>
            <span>Status</span>
            <select name="status" defaultValue={status ?? ""}>
              <option value="">All statuses</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <button type="submit">Filter</button>
          {query || status ? <Link href="/admin/appointments">Clear</Link> : null}
        </form>

        {appointments.length ? (
          <div className={styles.requestList}>
            {appointments.map((appointment) => (
              <article className={styles.requestCard} key={appointment.id}>
                <header className={styles.requestHeader}>
                  <div>
                    <p className={styles.cardEyebrow}>Submitted {formatCreatedAt(appointment.createdAt)}</p>
                    <h3>{stripFullStopsFromHeading(appointment.patientName)}</h3>
                  </div>
                  <span className={`${styles.status} ${statusClasses[appointment.status]}`}>
                    {statusLabels[appointment.status]}
                  </span>
                </header>
                <div className={styles.contactDetails}>
                  <a href={`tel:${appointment.phone}`}>{appointment.phone}</a>
                  {appointment.email ? (
                    <a href={`mailto:${appointment.email}`}>{appointment.email}</a>
                  ) : <span>No email provided</span>}
                </div>
                <dl className={styles.requestDetails}>
                  <div>
                    <dt>Preferred time</dt>
                    <dd>{formatClinicDateTime(appointment.requestedDate, appointment.requestedTime)} IST</dd>
                  </div>
                  <div>
                    <dt>Requested consultation</dt>
                    <dd>{appointment.consultationMode === "ONLINE" ? "Online" : "In person · Saket"}</dd>
                  </div>
                  <div>
                    <dt>Preferred contact methods</dt>
                    <dd>
                      {appointment.contactMethods.length
                        ? appointment.contactMethods.map((method) => contactMethodLabels[method]).join(" · ")
                        : "Not captured · legacy request"}
                    </dd>
                  </div>
                  <div>
                    <dt>Contact consent</dt>
                    <dd>
                      {appointment.contactConsentAt
                        ? `Recorded ${formatCreatedAt(appointment.contactConsentAt)} · ${
                            appointment.contactConsentNoticeVersion ?? "legacy notice"
                          }`
                        : "Not captured · legacy request"}
                    </dd>
                  </div>
                  {appointment.scheduledDate && appointment.scheduledTime ? (
                    <div>
                      <dt>{appointment.status === "CANCELLED" ? "Previous scheduled time" : "Appointment time"}</dt>
                      <dd>{formatClinicDateTime(appointment.scheduledDate, appointment.scheduledTime)} IST</dd>
                    </div>
                  ) : null}
                </dl>
                <AppointmentManagementForm appointment={appointment} />
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <h3>No appointment requests found</h3>
            <p>New patient requests will appear here. The clinic confirms each request by phone.</p>
          </div>
        )}

        {totalPages > 1 ? (
          <nav className={styles.pagination} aria-label="Appointment pages">
            {currentPage > 1 ? <Link href={pageHref(currentPage - 1)}>Previous</Link> : <span />}
            <span>Page {currentPage} of {totalPages}</span>
            {currentPage < totalPages ? <Link href={pageHref(currentPage + 1)}>Next</Link> : <span />}
          </nav>
        ) : null}
      </section>
    </main>
  );
}
