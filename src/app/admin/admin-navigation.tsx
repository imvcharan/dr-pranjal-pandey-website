"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./admin.module.scss";

export function AdminNavigation({
  showTeam,
  pendingAppointments,
}: {
  showTeam: boolean;
  pendingAppointments: number | null;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [hash, setHash] = useState("");

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [pathname]);

  const treatmentActive =
    pathname === "/admin" &&
    hash === "#entry-list-heading" &&
    searchParams.get("type") === "treatment";
  const blogActive =
    pathname === "/admin" &&
    hash === "#entry-list-heading" &&
    searchParams.get("type") === "post";
  const overviewActive =
    pathname === "/admin" && hash !== "#entry-list-heading";
  const libraryActive =
    (pathname === "/admin" &&
      hash === "#entry-list-heading" &&
      !searchParams.get("type")) ||
    (pathname.startsWith("/admin/content/") && pathname !== "/admin/content/new");
  const blogCreateActive =
    pathname === "/admin/content/new" && searchParams.get("type") !== "treatment";
  const treatmentCreateActive =
    pathname === "/admin/content/new" && searchParams.get("type") === "treatment";
  const appointmentsActive = pathname.startsWith("/admin/appointments");
  return (
    <nav className={styles.navigation} aria-label="Admin navigation">
      <Link href="/admin" aria-current={overviewActive ? "page" : undefined}>Overview</Link>
      <Link href="/admin/appointments" aria-current={appointmentsActive ? "page" : undefined}>
        Appointments
        {pendingAppointments ? (
          <span
            className={styles.navigationBadge}
            aria-label={`${pendingAppointments} new appointment requests`}
          >
            {pendingAppointments > 99 ? "99+" : pendingAppointments}
          </span>
        ) : null}
      </Link>
      <Link
        href="/admin?type=post#entry-list-heading"
        aria-current={blogActive ? "page" : undefined}
      >
        Blogs
      </Link>
      <Link
        href="/admin?type=treatment#entry-list-heading"
        aria-current={treatmentActive ? "page" : undefined}
      >
        Treatments
      </Link>
      <Link
        href="/admin#entry-list-heading"
        aria-current={libraryActive ? "page" : undefined}
      >
        All content
      </Link>
      <Link
        href="/admin/content/new?type=post"
        aria-current={blogCreateActive ? "page" : undefined}
      >
        Create blog post
      </Link>
      <Link
        href="/admin/content/new?type=treatment"
        aria-current={treatmentCreateActive ? "page" : undefined}
      >
        Create treatment
      </Link>
      <Link href="/admin/trash" aria-current={pathname === "/admin/trash" ? "page" : undefined}>
        Trash
      </Link>
      <Link href="/admin/media" aria-current={pathname.startsWith("/admin/media") ? "page" : undefined}>
        Media library
      </Link>
      {showTeam ? (
        <>
          <Link href="/admin/users" aria-current={pathname.startsWith("/admin/users") ? "page" : undefined}>
            Team
          </Link>
          <Link href="/admin/activity" aria-current={pathname.startsWith("/admin/activity") ? "page" : undefined}>
            Activity
          </Link>
          <Link href="/admin/superadmin" aria-current={pathname.startsWith("/admin/superadmin") ? "page" : undefined}>
            Superadmin
          </Link>
          <Link href="/admin/account" aria-current={pathname.startsWith("/admin/account") ? "page" : undefined}>
            Account and security
          </Link>
        </>
      ) : null}
    </nav>
  );
}
