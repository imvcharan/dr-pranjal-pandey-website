"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "@/lib/admin-auth";
import {
  AppointmentUpdateError,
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
  const actor = await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return { error: "This appointment request could not be identified. Reload the page and try again." };
  }

  let update;
  try {
    update = normalizeAppointmentUpdate({
      status: formData.get("status"),
      consultationMode: formData.get("consultationMode"),
      scheduledDate: formData.get("scheduledDate"),
      scheduledTime: formData.get("scheduledTime"),
    });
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
