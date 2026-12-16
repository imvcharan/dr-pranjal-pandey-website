import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { hasDatabaseConfiguration } from "@/lib/mysql";
import { LoginForm } from "./login-form";
import styles from "../admin.module.scss";

export const instant = false;

export default async function AdminLoginPage({
}: PageProps<"/admin/login">) {
  if (await getCurrentAdmin()) {
    redirect("/admin");
  }

  const adminPassword = process.env.SUPERADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const databaseConfigured = hasDatabaseConfiguration();
  const configured = Boolean(
    process.env.SUPERADMIN_EMAIL &&
    adminPassword &&
    adminPassword.length >= 8 &&
    sessionSecret &&
    sessionSecret.length >= 32 &&
    databaseConfigured,
  );

  return (
    <main className={styles.loginWrap}>
      <section className={styles.loginCard}>
        <p className={styles.eyebrow}>Restricted workspace</p>
        <h1>Superadmin sign in</h1>
        <p>Use the credentials configured in your local environment.</p>
        {!configured ? (
          <div className={styles.loginAlert}>
            Set SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD and ADMIN_SESSION_SECRET in .env.local.
          </div>
        ) : null}
        {!databaseConfigured ? (
          <div className={styles.loginAlert}>
            Set MYSQL_HOST, MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER, and MYSQL_PASSWORD, then start MySQL.
          </div>
        ) : null}
        <LoginForm configured={configured} />
      </section>
    </main>
  );
}
