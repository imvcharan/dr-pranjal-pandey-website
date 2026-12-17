"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./admin.module.scss";

export function AdminNavigation({ showTeam }: { showTeam: boolean }) {
  const pathname = usePathname();
  const [hash, setHash] = useState("");

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [pathname]);

  const overviewActive = pathname === "/admin" && hash !== "#entry-list-heading";
  const libraryActive =
    (pathname === "/admin" && hash === "#entry-list-heading") ||
    (pathname.startsWith("/admin/content/") && pathname !== "/admin/content/new");
  const appointmentsActive = pathname.startsWith("/admin/appointments");
  return (
    <nav className={styles.navigation} aria-label="Admin navigation">
      <Link href="/admin" aria-current={overviewActive ? "page" : undefined}>Overview</Link>
      <Link href="/admin/appointments" aria-current={appointmentsActive ? "page" : undefined}>
        Appointments
      </Link>
      <Link
        href="/admin#entry-list-heading"
        aria-current={libraryActive ? "page" : undefined}
      >
        Content library
      </Link>
      <Link
        href="/admin/content/new"
        aria-current={pathname === "/admin/content/new" ? "page" : undefined}
      >
        Create content
      </Link>
      <Link href="/admin/trash" aria-current={pathname === "/admin/trash" ? "page" : undefined}>
        Trash
      </Link>
      {showTeam ? (
        <>
          <Link href="/admin/users" aria-current={pathname.startsWith("/admin/users") ? "page" : undefined}>
            Team
          </Link>
          <Link href="/admin/activity" aria-current={pathname.startsWith("/admin/activity") ? "page" : undefined}>
            Activity
          </Link>
        </>
      ) : null}
    </nav>
  );
}
