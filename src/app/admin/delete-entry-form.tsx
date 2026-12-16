"use client";

import type { FormEvent } from "react";
import { deleteEditorialEntryAction } from "@/app/admin/actions";
import styles from "./admin.module.scss";

export function DeleteEntryForm({ id, title }: { id: string; title: string }) {
  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Permanently delete "${title}"?`)) {
      event.preventDefault();
    }
  }

  return (
    <form action={deleteEditorialEntryAction} onSubmit={confirmDelete}>
      <input type="hidden" name="id" value={id} />
      <button className={styles.dangerButton} type="submit">Delete</button>
    </form>
  );
}
