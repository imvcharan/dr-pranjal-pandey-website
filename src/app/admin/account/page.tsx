import { requireAdmin } from "@/lib/admin-auth";
import { PasswordChangeForm } from "./password-change-form";
import styles from "../admin.module.scss";

export const instant = false;

export default async function AdminAccountPage() {
  const user = await requireAdmin();

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Workspace settings</p>
          <h1>Account and security</h1>
          <p className={styles.subheading}>Manage your account details and password.</p>
        </div>
      </header>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>Profile</p>
            <h2>Account details</h2>
          </div>
        </div>
        <dl className={styles.accountDetails}>
          <div>
            <dt>Email address</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{user.role === "SUPERADMIN" ? "Superadmin" : "Admin"}</dd>
          </div>
          <div>
            <dt>Account management</dt>
            <dd>{user.id ? "Workspace-managed" : "Environment-managed"}</dd>
          </div>
        </dl>
      </section>

      {user.id ? (
        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.panelEyebrow}>Password</p>
              <h2>Change your password</h2>
            </div>
          </div>
          <p className={styles.securityIntro}>
            Use at least 12 characters. Changing your password revokes existing sessions and signs
            you out.
          </p>
          <PasswordChangeForm />
        </section>
      ) : (
        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.panelEyebrow}>Password</p>
              <h2>Environment-managed credentials</h2>
            </div>
          </div>
          <p className={styles.securityIntro}>
            The Superadmin password is managed through the deployment environment and is never
            displayed in this workspace. Update SUPERADMIN_PASSWORD in the deployment secrets to
            change it; existing Superadmin sessions will then be revoked.
          </p>
        </section>
      )}
    </main>
  );
}
