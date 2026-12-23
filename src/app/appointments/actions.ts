"use server";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  getDatabaseFailureMessage,
  hasDatabaseConfiguration,
} from "@/lib/mysql";
import { createAppointmentRequest } from "@/lib/appointment-data";
import {
  AppointmentInputError,
  normalizeAppointmentRequest,
} from "@/lib/appointment-workflows.mjs";
import { getClientAddress } from "@/lib/login-rate-limit";

export type AppointmentRequestActionState = {
  error?: string;
  success?: boolean;
  reference?: string;
};

function hashRequesterAddress(address: string, secret: string) {
  return createHmac("sha256", secret).update(address).digest("hex");
}

export async function submitAppointmentRequestAction(
  _previousState: AppointmentRequestActionState,
  formData: FormData,
): Promise<AppointmentRequestActionState> {
  if (String(formData.get("website") ?? "").trim()) {
    return { error: "We could not accept this request. Please call the clinic for assistance." };
  }

  let request;
  try {
    request = normalizeAppointmentRequest({
      patientName: formData.get("patientName"),
      phone: formData.get("phone"),
      email: formData.get("email"),
      contactMethods: formData.getAll("contactMethods"),
      consultationMode: formData.get("consultationMode"),
      preferredDate: formData.get("preferredDate"),
      preferredTime: formData.get("preferredTime"),
      consent: formData.get("consent") === "on",
    });
  } catch (error) {
    if (error instanceof AppointmentInputError) {
      return { error: error.message };
    }
    throw error;
  }

  if (!hasDatabaseConfiguration()) {
    console.error("Appointment request could not be saved: database configuration is missing.");
    return {
      error: "Online requests are temporarily unavailable. Please contact the clinic directly to arrange a visit.",
    };
  }
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    console.error("Appointment request could not be saved: ADMIN_SESSION_SECRET is missing or too short.");
    return {
      error: "Online requests are temporarily unavailable. Please contact the clinic directly to arrange a visit.",
    };
  }

  let saved: string | false;
  try {
    const address = getClientAddress(await headers());
    saved = await createAppointmentRequest(request, hashRequesterAddress(address, secret));
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : "unknown database error";
      console.error(
        "Appointment request database failure:",
        code,
        databaseMessage,
      );
      return {
        error: "Online requests are temporarily unavailable. Please contact the clinic directly to arrange a visit.",
      };
    }
    throw error;
  }
  if (!saved) {
    return {
      error: "Too many requests were submitted from this network. Please contact the clinic for assistance.",
    };
  }

  revalidatePath("/admin/appointments");
  return { success: true, reference: saved };
}
