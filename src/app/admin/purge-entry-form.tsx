"use client";

import type { FormEvent } from "react";
import { purgeTrashedEntryAction } from "@/app/admin/actions";
import styles from "./admin.module.scss";

export function PurgeEntryForm({ id, title }: { id: string; title: string }) {
  function confirmPurge(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Permanently delete "${title}"? This cannot be undone.`)) {
      event.preventDefault();
    }
  }

  return (
    <form action={purgeTrashedEntryAction} onSubmit={confirmPurge}>
      <input type="hidden" name="id" value={id} />
      <button className={styles.dangerButton} type="submit">Delete permanently</button>
    </form>
  );
}
