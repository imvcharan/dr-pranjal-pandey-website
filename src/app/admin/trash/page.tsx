import { restoreTrashedEntryAction } from "@/app/admin/actions";
import { PurgeEntryForm } from "@/app/admin/purge-entry-form";
import { requireEditor } from "@/lib/admin-auth";
import { listDeletedEditorialEntries } from "@/lib/editorial-data";
import styles from "../admin.module.scss";

export const instant = false;

export default async function AdminTrashPage({
  searchParams,
}: PageProps<"/admin/trash">) {
  const user = await requireEditor();
  const params = await searchParams;
  const notice = Array.isArray(params.notice) ? params.notice[0] : params.notice;
  const entries = await listDeletedEditorialEntries();
  const notices: Record<string, string> = {
    restored: "Content restored.",
    purged: "Content permanently deleted.",
  };

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Recovery</p>
          <h1>Trash</h1>
          <p className={styles.subheading}>Restore content or permanently remove it.</p>
        </div>
      </header>
      {notice && notices[notice] ? <p className={styles.notice} role="status">{notices[notice]}</p> : null}
      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <h2>Deleted content</h2>
          <span className={styles.resultCount}>{entries.length} items</span>
        </div>
        {entries.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.entryTable}>
              <thead>
                <tr>
                  <th scope="col">Content</th>
                  <th scope="col">Type</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => entry.id ? (
                  <tr key={entry.id}>
                    <td>
                      <div className={styles.entryTitle}>{entry.title}</div>
                      <div className={styles.entrySlug}>/{entry.slug}/</div>
                    </td>
                    <td>{entry.type === "post" ? "Article" : "Treatment guide"}</td>
                    <td>In trash</td>
                    <td>
                      <div className={styles.rowActions}>
                        <form action={restoreTrashedEntryAction}>
                          <input type="hidden" name="id" value={entry.id} />
                          <button type="submit">Restore</button>
                        </form>
                        {user.role === "SUPERADMIN" ? (
                          <PurgeEntryForm id={entry.id} title={entry.title} />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ) : null)}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>
            <h3>Trash is empty</h3>
            <p>Deleted content will stay here until it is restored or permanently removed.</p>
          </div>
        )}
      </section>
    </main>
  );
}
