"use client";

import { useActionState } from "react";
import {
  createAdminUserAction,
  type AdminUserActionState,
  resetAdminUserPasswordAction,
  setAdminUserActiveAction,
} from "@/app/admin/user-actions";
import type { ManagedAdminUser } from "@/lib/admin-users";
import styles from "../admin.module.scss";

export function UserManagement({
  users,
  notice,
  error,
}: {
  users: ManagedAdminUser[];
  notice?: string;
  error?: string;
}) {
  const [state, action, pending] = useActionState<AdminUserActionState, FormData>(
    createAdminUserAction,
    {},
  );
  const notices: Record<string, string> = {
    "user-created": "Admin account created.",
    "user-activated": "Admin account activated.",
    "user-deactivated": "Admin account deactivated and sessions revoked.",
    "password-reset": "Password changed and previous sessions revoked.",
  };

  return (
    <div className={styles.userWorkspace}>
      {notice && notices[notice] ? (
        <p className={styles.notice} role="status">{notices[notice]}</p>
      ) : null}
      {error === "user-not-found" ? (
        <p className={styles.formError} role="alert">
          This admin account no longer exists. Refresh the list and try again.
        </p>
      ) : null}
      {error === "database" ? (
        <p className={styles.formError} role="alert">
          The account change could not be completed. Check the database connection and try again.
        </p>
      ) : null}
      <section className={`${styles.panel} ${styles.userCreatePanel}`}>
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>Team access</p>
            <h2>Create an editor account</h2>
          </div>
        </div>
        <p className={styles.userIntro}>
          Editors can create, edit, and publish content. Only the environment-based superadmin
          can manage accounts.
        </p>
        <form action={action} className={styles.userCreateForm}>
          <label className={styles.field}>
            Email address
            <input name="email" type="email" maxLength={254} required autoComplete="email" />
          </label>
          <label className={styles.field}>
            Temporary password
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </label>
          <button className={styles.primaryButton} type="submit" disabled={pending}>
            {pending ? "Creating account…" : "Create editor"}
          </button>
        </form>
        <p className={styles.helpText}>
          Share the password securely. There is no email invitation or self-service recovery;
          reset it here when needed.
        </p>
        {state.error ? <p className={styles.formError} role="alert">{state.error}</p> : null}
      </section>

      <section className={styles.panel} aria-labelledby="team-table-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>User management</p>
            <h2 id="team-table-heading">Editor accounts</h2>
          </div>
          <span className={styles.resultCount}>{users.length} accounts</span>
        </div>
        {users.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.entryTable}>
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                  <th scope="col"><span className={styles.srOnly}>Account actions</span></th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className={styles.entryTitle}>{user.email}</td>
                    <td>Editor</td>
                    <td>{user.active ? "Active" : "Deactivated"}</td>
                    <td>{new Date(user.createdAt).toLocaleDateString("en-IN")}</td>
                    <td>
                      <div className={styles.userActions}>
                        <form action={resetAdminUserPasswordAction} className={styles.userResetForm}>
                          <input type="hidden" name="id" value={user.id} />
                          <label className={styles.srOnly} htmlFor={`password-${user.id}`}>
                            New password for {user.email}
                          </label>
                          <input
                            id={`password-${user.id}`}
                            name="password"
                            type="password"
                            minLength={12}
                            maxLength={128}
                            placeholder="New password"
                            required
                            autoComplete="new-password"
                          />
                          <button className={styles.secondaryButton} type="submit">Reset</button>
                        </form>
                        <form action={setAdminUserActiveAction}>
                          <input type="hidden" name="id" value={user.id} />
                          <input type="hidden" name="active" value={String(!user.active)} />
                          <button className={styles.secondaryButton} type="submit">
                            {user.active ? "Deactivate" : "Activate"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.userNoAccounts}>No additional editor accounts yet.</p>
        )}
      </section>
    </div>
  );
}
