import { requireAdmin } from "@/lib/admin-auth";
import { hasDatabaseConfiguration } from "@/lib/mysql";
import { EditorialForm } from "@/app/admin/content-form";
import styles from "@/app/admin/admin.module.scss";

export const instant = false;

export default async function NewEditorialEntryPage({
  searchParams,
}: PageProps<"/admin/content/new">) {
  await requireAdmin();
  const params = await searchParams;
  const defaultType = params.type === "treatment" ? "treatment" : "post";
  if (!hasDatabaseConfiguration()) {
    return (
      <main className={styles.content}>
        <p className={styles.eyebrow}>Database connection required</p>
        <h1>Finish local setup</h1>
        <p className={styles.subheading}>
          Configure the MYSQL_* values and start the MySQL service before creating content.
        </p>
      </main>
    );
  }
  return <EditorialForm defaultType={defaultType} />;
}
