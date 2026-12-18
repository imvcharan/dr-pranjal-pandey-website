import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { listAdminAuditLogForActor } from "@/lib/editorial-data";
import styles from "../admin.module.scss";

export const instant = false;

export default async function SuperadminProfilePage() {
  await requireAdmin();
  const email = process.env.SUPERADMIN_EMAIL?.trim();
  if (!email) {
    throw new Error("SUPERADMIN_EMAIL must be configured before viewing the workspace owner.");
  }
  const activity = await listAdminAuditLogForActor(email, 100);

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Workspace ownership</p>
          <h1>Superadmin</h1>
          <p className={styles.subheading}>View the workspace owner and their recorded activity.</p>
        </div>
        <Link className={styles.secondaryButton} href="/admin/activity">View all activity</Link>
      </header>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>Account details</p>
            <h2>Workspace owner</h2>
          </div>
          <span className={styles.resultCount}>Superadmin</span>
        </div>
        <dl className={styles.accountDetails}>
          <div>
            <dt>Email address</dt>
            <dd>{email}</dd>
          </div>
          <div>
            <dt>Account type</dt>
            <dd>Environment-managed</dd>
          </div>
          <div>
            <dt>Credentials</dt>
            <dd>Managed securely in deployment settings</dd>
          </div>
        </dl>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>Audit trail</p>
            <h2>Superadmin activity</h2>
          </div>
          <span className={styles.resultCount}>Latest {activity.length}</span>
        </div>
        {activity.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.entryTable}>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Action</th>
                  <th scope="col">Item</th>
                  <th scope="col">Reference</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((event) => (
                  <tr key={event.id}>
                    <td>{new Date(event.createdAt).toLocaleString("en-IN")}</td>
                    <td>{event.action.replaceAll("_", " ").toLowerCase()}</td>
                    <td>{event.entityType.toLowerCase()}</td>
                    <td>{event.entityId ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>
            <h3>No recorded activity yet</h3>
            <p>Superadmin workspace changes and sign-ins will appear here.</p>
          </div>
        )}
      </section>
    </main>
  );
}
