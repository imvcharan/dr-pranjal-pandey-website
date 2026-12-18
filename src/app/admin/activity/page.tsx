import { requireAdmin } from "@/lib/admin-auth";
import { listAdminAuditLog } from "@/lib/editorial-data";
import styles from "../admin.module.scss";

export const instant = false;

export default async function AdminActivityPage() {
  await requireAdmin();
  const events = await listAdminAuditLog(200);
  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Security and accountability</p>
          <h1>Activity log</h1>
          <p className={styles.subheading}>Recent sign-ins, account changes, and workspace activity.</p>
        </div>
      </header>
      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <h2>Recent activity</h2>
          <span className={styles.resultCount}>Latest {events.length}</span>
        </div>
        {events.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.entryTable}>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Who</th>
                  <th scope="col">Action</th>
                  <th scope="col">Item</th>
                  <th scope="col">Reference</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td>{new Date(event.createdAt).toLocaleString("en-IN")}</td>
                    <td>{event.actorEmail}</td>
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
            <h3>No activity yet</h3>
            <p>Account and editorial changes will be recorded here.</p>
          </div>
        )}
      </section>
    </main>
  );
}
