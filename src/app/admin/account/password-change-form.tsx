"use client";

import { useActionState } from "react";
import {
  changeOwnAdminPasswordAction,
  type AdminPasswordActionState,
} from "@/app/admin/user-actions";
import styles from "../admin.module.scss";

export function PasswordChangeForm() {
  const [state, action, pending] = useActionState<AdminPasswordActionState, FormData>(
    changeOwnAdminPasswordAction,
    {},
  );

  return (
    <form action={action} className={styles.securityForm}>
      <label className={styles.field}>
        Current password
        <input
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
        />
      </label>
      <label className={styles.field}>
        New password
        <input
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
        />
      </label>
      <label className={styles.field}>
        Confirm new password
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
        />
      </label>
      {state.error ? <p className={styles.formError} role="alert">{state.error}</p> : null}
      <button className={styles.primaryButton} type="submit" disabled={pending}>
        {pending ? "Updating password…" : "Update password"}
      </button>
    </form>
  );
}
