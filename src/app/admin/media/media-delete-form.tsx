"use client";

import type { FormEvent } from "react";
import { deleteUnusedEditorialMediaAction } from "@/app/admin/media-actions";
import styles from "../admin.module.scss";

export function MediaDeleteForm({
  id,
  filename,
}: {
  id: string;
  filename: string;
}) {
  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Permanently delete the unused image "${filename}"?`)) {
      event.preventDefault();
    }
  }

  return (
    <form action={deleteUnusedEditorialMediaAction} onSubmit={confirmDelete}>
      <input type="hidden" name="id" value={id} />
      <button className={styles.dangerButton} type="submit">Delete unused image</button>
    </form>
  );
}
