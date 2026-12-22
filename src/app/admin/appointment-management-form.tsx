"use client";

import { useActionState } from "react";
import type { AppointmentRecord } from "@/lib/appointment-data";
import {
  canChangeAppointmentStatus,
  type AppointmentStatus,
} from "@/lib/appointment-workflows.mjs";
import {
  updateAppointmentAction,
  type AppointmentUpdateActionState,
} from "./appointment-actions";
import styles from "./appointments/appointments.module.scss";

const statuses: Array<{ value: AppointmentStatus; label: string }> = [
  { value: "PENDING", label: "New request" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function AppointmentManagementForm({
  appointment,
}: {
  appointment: AppointmentRecord;
}) {
  const [state, action, pending] = useActionState<AppointmentUpdateActionState, FormData>(
    updateAppointmentAction,
    {},
  );

  return (
    <form className={styles.managementForm} action={action}>
      <input type="hidden" name="id" value={appointment.id} />
      <label className={styles.field}>
        Request status
        <select name="status" defaultValue={appointment.status} required>
          {statuses.filter((status) =>
            canChangeAppointmentStatus(appointment.status, status.value),
          ).map((status) => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Consultation type
        <select name="consultationMode" defaultValue={appointment.consultationMode} required>
          <option value="IN_PERSON">In person · Saket clinic</option>
          <option value="ONLINE">Online consultation</option>
        </select>
      </label>
      <label className={styles.field}>
        Confirmed date
        <input name="scheduledDate" type="date" defaultValue={appointment.scheduledDate ?? ""} />
      </label>
      <label className={styles.field}>
        Confirmed time
        <input name="scheduledTime" type="time" defaultValue={appointment.scheduledTime ?? ""} />
      </label>
      {state.error ? <p className={styles.formError} role="alert">{state.error}</p> : null}
      {state.saved ? <p className={styles.savedNotice} role="status">Appointment updated.</p> : null}
      <button className={styles.saveButton} type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save appointment"}
      </button>
    </form>
  );
}
