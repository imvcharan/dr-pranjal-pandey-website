"use client";

import type { FormEvent } from "react";
import { deleteEditorialEntryAction } from "@/app/admin/actions";
import styles from "./admin.module.scss";

export function DeleteEntryForm({
  id,
  title,
  type,
}: {
  id: string;
  title: string;
  type?: "post" | "treatment";
}) {
  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Move "${title}" to trash? You can restore it later.`)) {
      event.preventDefault();
    }
  }

  return (
    <form action={deleteEditorialEntryAction} onSubmit={confirmDelete}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="type" value={type ?? ""} />
      <button className={styles.dangerButton} type="submit">Move to trash</button>
    </form>
  );
}
