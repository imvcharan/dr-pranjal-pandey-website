import { notFound } from "next/navigation";
import { EditorialForm } from "@/app/admin/content-form";
import { requireSuperadmin } from "@/lib/admin-auth";
import { findEntryById } from "@/lib/editorial-data";
import { hasDatabaseConfiguration } from "@/lib/mysql";
import styles from "@/app/admin/admin.module.scss";

export const instant = false;

export default async function EditEditorialEntryPage({
  params,
}: PageProps<"/admin/content/[id]/edit">) {
  await requireSuperadmin();
  if (!hasDatabaseConfiguration()) {
    return (
      <main className={styles.content}>
        <p className={styles.eyebrow}>Database connection required</p>
        <h1>Finish local setup</h1>
        <p className={styles.subheading}>Configure DATABASE_URL and start local MySQL.</p>
      </main>
    );
  }
  const { id } = await params;
  const entry = await findEntryById(id);
  if (!entry) {
    notFound();
  }
  return <EditorialForm entry={entry} />;
}
