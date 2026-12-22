"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import {
  AppointmentUpdateError,
  getAppointmentUpdateState,
  purgeExpiredClosedAppointments,
  updateAppointment,
} from "@/lib/appointment-data";
import {
  AppointmentInputError,
  normalizeAppointmentUpdate,
} from "@/lib/appointment-workflows.mjs";
import { getDatabaseFailureMessage } from "@/lib/mysql";

export type AppointmentUpdateActionState = {
  error?: string;
  saved?: boolean;
};

export async function updateAppointmentAction(
  _previousState: AppointmentUpdateActionState,
  formData: FormData,
): Promise<AppointmentUpdateActionState> {
  const actor = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return { error: "This appointment request could not be identified. Reload the page and try again." };
  }

  let existingAppointment;
  try {
    existingAppointment = await getAppointmentUpdateState(id);
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : "unknown database error";
      console.error("Appointment lookup database failure:", code);
      return { error: `Could not load this appointment. ${databaseMessage}` };
    }
    throw error;
  }
  if (!existingAppointment) {
    return { error: "This appointment request no longer exists. Reload the page and try again." };
  }

  let update;
  try {
    update = normalizeAppointmentUpdate({
      status: formData.get("status"),
      consultationMode: formData.get("consultationMode"),
      scheduledDate: formData.get("scheduledDate"),
      scheduledTime: formData.get("scheduledTime"),
    }, new Date(), existingAppointment);
  } catch (error) {
    if (error instanceof AppointmentInputError) {
      return { error: error.message };
    }
    throw error;
  }

  try {
    await updateAppointment(id, update, actor.email);
  } catch (error) {
    if (error instanceof AppointmentUpdateError) {
      return { error: error.message };
    }
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : "unknown database error";
      console.error("Appointment update database failure:", code);
      return { error: `Could not save this appointment. ${databaseMessage}` };
    }
    throw error;
  }

  revalidatePath("/admin/appointments");
  return { saved: true };
}

export async function purgeExpiredAppointmentsAction() {
  const actor = await requireAdmin();
  let deletedCount: number;
  try {
    deletedCount = await purgeExpiredClosedAppointments(actor.email);
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (!databaseMessage) {
      throw error;
    }
    const code = error && typeof error === "object" && "code" in error
      ? error.code
      : "unknown database error";
    console.error("Appointment retention purge database failure:", code);
    redirect("/admin/appointments?retention=failed");
  }
  revalidatePath("/admin/appointments");
  redirect(`/admin/appointments?retention=complete&deleted=${deletedCount}`);
}
