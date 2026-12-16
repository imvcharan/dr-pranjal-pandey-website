"use client";

import Link from "next/link";
import { useEffect } from "react";
import styles from "./admin.module.scss";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin workspace request failed:", error);
  }, [error]);

  return (
    <main className={styles.content}>
      <p className={styles.eyebrow}>Request failed</p>
      <h1>We couldn&apos;t complete that action</h1>
      <p className={styles.subheading}>
        Your changes may not have been saved. Retry, or return to the editorial overview.
      </p>
      <div className={styles.formActions}>
        <button className={styles.primaryButton} onClick={reset} type="button">
          Try again
        </button>
        <Link className={styles.secondaryButton} href="/admin">
          Editorial overview
        </Link>
      </div>
    </main>
  );
}
