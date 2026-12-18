"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";
import styles from "../admin.module.scss";

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(loginAction, {});

  return (
    <form action={action} className={styles.loginFields}>
      <label className={styles.field}>
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label className={styles.field}>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error ? <p className={styles.loginAlert} role="alert">{state.error}</p> : null}
      <button
        className={`${styles.primaryButton} ${styles.loginSubmit}`}
        type="submit"
        disabled={!configured || pending}
        aria-busy={pending}
      >
        {pending ? <span className={styles.loginSpinner} aria-hidden="true" /> : null}
        {pending ? "Signing in securely…" : "Sign in securely"}
      </button>
      <p className={styles.helpText}>
        Forgot your password? Ask another workspace admin to reset your account.
      </p>
    </form>
  );
}
