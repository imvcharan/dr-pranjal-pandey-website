import { notFound } from "next/navigation";
import Link from "next/link";
import { restoreEditorialRevisionAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin-auth";
import { findEntryById, listEditorialRevisions } from "@/lib/editorial-data";
import styles from "@/app/admin/admin.module.scss";

export const instant = false;

export default async function EditorialHistoryPage({
  params,
  searchParams,
}: PageProps<"/admin/content/[id]/history">) {
  await requireAdmin();
  const { id } = await params;
  const [entry, revisions, query] = await Promise.all([
    findEntryById(id),
    listEditorialRevisions(id),
    searchParams,
  ]);
  if (!entry) {
    notFound();
  }
  const notice = Array.isArray(query.notice) ? query.notice[0] : query.notice;

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Content history</p>
          <h1>Revision history</h1>
          <p className={styles.subheading}>{entry.title}</p>
        </div>
        <Link className={styles.secondaryButton} href={`/admin/content/${id}/edit`}>Back to editor</Link>
      </header>
      {notice === "revision-restored" ? (
        <p className={styles.notice} role="status">Revision restored.</p>
      ) : null}
      {query.error === "slug-conflict" ? (
        <p className={styles.formError} role="alert">
          This revision&apos;s URL slug is now in use by another page. Change that page&apos;s slug before restoring this version.
        </p>
      ) : null}
      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <h2>Saved versions</h2>
          <span className={styles.resultCount}>{revisions.length} versions</span>
        </div>
        {revisions.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.entryTable}>
              <thead>
                <tr>
                  <th scope="col">Saved</th>
                  <th scope="col">Change</th>
                  <th scope="col">Title</th>
                  <th scope="col">By</th>
                  <th scope="col">Restore</th>
                </tr>
              </thead>
              <tbody>
                {revisions.map((revision) => (
                  <tr key={revision.id}>
                    <td>{new Date(revision.createdAt).toLocaleString("en-IN")}</td>
                    <td>{revision.revisionType.toLowerCase()}</td>
                    <td>{String(revision.snapshot.title ?? "Untitled")}</td>
                    <td>{revision.actorEmail}</td>
                    <td>
                      <form action={restoreEditorialRevisionAction}>
                        <input type="hidden" name="id" value={id} />
                        <input type="hidden" name="revision" value={revision.id} />
                        <button className={styles.secondaryButton} type="submit">Restore</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>
            <h3>No saved versions yet</h3>
            <p>Future edits, publishing changes, and restores will be recorded here.</p>
          </div>
        )}
      </section>
    </main>
  );
}
