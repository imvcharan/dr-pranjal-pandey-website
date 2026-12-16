import { Suspense } from "react";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { hasDatabaseConfiguration } from "@/lib/mysql";
import styles from "./admin.module.scss";

export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={`adminFrame ${styles.adminFrame}`}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/admin" aria-label="Superadmin dashboard">
          <span className={styles.brandMark}>N</span>
          <span>
            <strong>NeuroMind</strong>
            <small>CONTENT STUDIO</small>
          </span>
        </Link>
        <div className={styles.workspaceLabel}>WORKSPACE</div>
        <nav className={styles.navigation} aria-label="Admin navigation">
          <Link href="/admin">Overview</Link>
          <Link href="/admin#entry-list-heading">Articles &amp; guides</Link>
          <Link href="/admin/content/new">Create content</Link>
        </nav>
        <div className={styles.sidebarFoot}>
          <span className={styles.statusDot} />
          {hasDatabaseConfiguration() ? "MySQL configured" : "MySQL setup needed"}
        </div>
      </aside>
      <div className={styles.adminMain}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}>Workspace <span>/</span> Superadmin</div>
          <form action={logoutAction}>
            <button className={styles.signOut} type="submit">Sign out</button>
          </form>
        </header>
        <Suspense
          fallback={<main className={styles.content}>Loading superadmin workspace…</main>}
        >
          {children}
        </Suspense>
      </div>
    </div>
  );
}
