import { requireAdmin } from "@/lib/admin-auth";
import { listManagedAdminUsers } from "@/lib/admin-users";
import styles from "../admin.module.scss";
import { UserManagement } from "./user-management";

export const instant = false;

export default async function AdminUsersPage({
  searchParams,
}: PageProps<"/admin/users">) {
  const actor = await requireAdmin();
  const params = await searchParams;
  const notice = Array.isArray(params.notice) ? params.notice[0] : params.notice;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const users = await listManagedAdminUsers();

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Workspace access</p>
          <h1>Team access</h1>
          <p className={styles.subheading}>Create and manage admin accounts for this workspace.</p>
        </div>
      </header>
      <UserManagement
        users={users}
        currentAdminId={actor.id}
        notice={notice}
        error={error}
      />
    </main>
  );
}
