"use client";

import { useActionState } from "react";
import { bulkEditorialEntriesAction } from "@/app/admin/actions";
import styles from "./admin.module.scss";

export function BulkActions({ type }: { type?: "post" | "treatment" }) {
  const [state, action, pending] = useActionState(bulkEditorialEntriesAction, {});
  return (
    <div className={styles.bulkActions}>
      <form id="bulk-action-form" action={action}>
        <input type="hidden" name="type" value={type ?? ""} />
        <span>With selected:</span>
        <button type="submit" name="operation" value="publish" disabled={pending}>Publish</button>
        <button type="submit" name="operation" value="unpublish" disabled={pending}>Unpublish</button>
        <button
          type="submit"
          name="operation"
          value="trash"
          disabled={pending}
          onClick={(event) => {
            if (!window.confirm("Move all selected content to trash? You can restore it later.")) {
              event.preventDefault();
            }
          }}
        >
          Move to trash
        </button>
        {pending ? <span className={styles.srOnly} role="status">Applying changes…</span> : null}
      </form>
      {state.error ? <p className={styles.bulkError} role="alert">{state.error}</p> : null}
    </div>
  );
}
