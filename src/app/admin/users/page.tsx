import { requireSuperadmin } from "@/lib/admin-auth";
import { listManagedAdminUsers } from "@/lib/admin-users";
import styles from "../admin.module.scss";
import { UserManagement } from "./user-management";

export const instant = false;

export default async function AdminUsersPage({
  searchParams,
}: PageProps<"/admin/users">) {
  await requireSuperadmin();
  const params = await searchParams;
  const notice = Array.isArray(params.notice) ? params.notice[0] : params.notice;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const users = await listManagedAdminUsers();

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Superadmin controls</p>
          <h1>Team access</h1>
          <p className={styles.subheading}>Create and manage accounts for your content editors.</p>
        </div>
      </header>
      <UserManagement users={users} notice={notice} error={error} />
    </main>
  );
}
