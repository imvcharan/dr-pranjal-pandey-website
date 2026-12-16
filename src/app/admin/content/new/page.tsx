import { requireSuperadmin } from "@/lib/admin-auth";
import { hasDatabaseConfiguration } from "@/lib/mysql";
import { EditorialForm } from "@/app/admin/content-form";
import styles from "@/app/admin/admin.module.scss";

export const instant = false;

export default async function NewEditorialEntryPage() {
  await requireSuperadmin();
  if (!hasDatabaseConfiguration()) {
    return (
      <main className={styles.content}>
        <p className={styles.eyebrow}>Database connection required</p>
        <h1>Finish local setup</h1>
        <p className={styles.subheading}>
          Configure DATABASE_URL and start the MySQL service before creating content.
        </p>
      </main>
    );
  }
  return <EditorialForm />;
}
