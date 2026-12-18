import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AdminFrame } from "@/app/admin/admin-frame";
import { logoutAction } from "@/app/admin/actions";
import { AdminNavigation } from "@/app/admin/admin-navigation";
import { countPendingAppointments } from "@/lib/appointment-data";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDatabaseHealth } from "@/lib/mysql";
import styles from "./admin.module.scss";

export const instant = false;

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminFrame>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/admin" aria-label="Admin workspace">
          <span className={styles.brandMark}>N</span>
          <span>
            <strong>NeuroMind</strong>
            <small>CLINIC WORKSPACE</small>
          </span>
        </Link>
        <div className={styles.workspaceLabel}>CLINIC OPERATIONS</div>
        <Suspense fallback={<nav className={styles.navigation} aria-label="Admin navigation" />}>
          <AdminNavigationServer />
        </Suspense>
        <Suspense fallback={<div className={styles.sidebarFoot}>Checking database…</div>}>
          <DatabaseStatus />
        </Suspense>
      </aside>
      <div className={styles.adminMain}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}>Workspace <span>/</span> Administration</div>
          <form action={logoutAction}>
            <button className={styles.signOut} type="submit">Sign out</button>
          </form>
        </header>
        <Suspense fallback={<DashboardLoading />}>
          {children}
        </Suspense>
      </div>
    </AdminFrame>
  );
}

async function AdminNavigationServer() {
  const user = await getCurrentAdmin();
  const health = user ? await getDatabaseHealth() : null;
  const pendingAppointments = health?.status === "connected"
    ? await countPendingAppointments()
    : null;
  return (
    <AdminNavigation
      showTeam={Boolean(user)}
      pendingAppointments={pendingAppointments}
    />
  );
}

async function DatabaseStatus() {
  const health = await getDatabaseHealth();
  const statusClass = health.status === "connected"
    ? styles.statusConnected
    : health.status === "unavailable" || health.status === "invalid"
      ? styles.statusDisconnected
      : styles.statusWarning;
  return (
    <div className={styles.sidebarFoot} title={health.message}>
      <span className={`${styles.statusDot} ${statusClass}`} aria-hidden="true" />
      {health.message}
    </div>
  );
}

function DashboardLoading() {
  return (
    <main className={`${styles.content} ${styles.loadingDashboard}`} aria-busy="true">
      <div className={styles.loadingHeading}>
        <span className={styles.skeletonLine} />
        <span className={`${styles.skeletonLine} ${styles.skeletonTitle}`} />
        <span className={`${styles.skeletonLine} ${styles.skeletonSubtitle}`} />
      </div>
      <div className={styles.loadingStats} aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <div className={styles.loadingPanel} aria-hidden="true">
        <span /><span /><span />
      </div>
      <span className={styles.srOnly} role="status">Loading your content workspace…</span>
    </main>
  );
}
