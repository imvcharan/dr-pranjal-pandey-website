"use client";

import type { FormEvent } from "react";
import { purgeExpiredAppointmentsAction } from "./appointment-actions";
import styles from "./appointments/appointments.module.scss";

export function AppointmentRetentionCleanup({
  expiredCount,
}: {
  expiredCount: number;
}) {
  function confirmPurge(event: FormEvent<HTMLFormElement>) {
    if (
      !window.confirm(
        `Permanently delete ${expiredCount} appointment requests that are past the 90-day retention period?`,
      )
    ) {
      event.preventDefault();
    }
  }

  if (!expiredCount) {
    return <p className={styles.retentionStatus}>No closed requests are due for deletion.</p>;
  }

  return (
    <form action={purgeExpiredAppointmentsAction} onSubmit={confirmPurge}>
      <button className={styles.retentionButton} type="submit">
        Delete {expiredCount} expired {expiredCount === 1 ? "request" : "requests"}
      </button>
    </form>
  );
}
