import { redirect } from "next/navigation";
import { hasValidSuperadminSession } from "@/lib/admin-auth";
import { hasDatabaseConfiguration } from "@/lib/mysql";
import { LoginForm } from "./login-form";
import styles from "../admin.module.scss";

export const instant = false;

export default async function AdminLoginPage({
}: PageProps<"/admin/login">) {
  if (await hasValidSuperadminSession()) {
    redirect("/admin");
  }

  const adminPassword = process.env.SUPERADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const configured = Boolean(
    process.env.SUPERADMIN_EMAIL &&
    adminPassword &&
    adminPassword.length >= 12 &&
    sessionSecret &&
    sessionSecret.length >= 32 &&
    hasDatabaseConfiguration(),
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
        {!process.env.DATABASE_URL ? (
          <div className={styles.loginAlert}>
            Configure DATABASE_URL and start the local MySQL service before using content tools.
          </div>
        ) : null}
        <LoginForm configured={configured} />
      </section>
    </main>
  );
}
