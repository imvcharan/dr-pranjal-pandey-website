export type ConsultationMode = "IN_PERSON" | "ONLINE";
export type ContactMethod = "EMAIL" | "CALL" | "SMS" | "WHATSAPP";
export const contactMethodOptions: readonly ContactMethod[];
export type AppointmentStatus =
  | "PENDING"
  | "CONTACTED"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED";

export type AppointmentRequestInput = {
  patientName: unknown;
  phone: unknown;
  email: unknown;
  contactMethods: unknown;
  consultationMode: unknown;
  preferredDate: unknown;
  preferredTime: unknown;
  consent: unknown;
};

export type NormalizedAppointmentRequest = {
  patientName: string;
  phone: string;
  email: string | null;
  contactMethods: ContactMethod[];
  consultationMode: ConsultationMode;
  preferredDate: string;
  preferredTime: string;
};

export type AppointmentUpdateInput = {
  status: unknown;
  consultationMode: unknown;
  scheduledDate: unknown;
  scheduledTime: unknown;
};

export type NormalizedAppointmentUpdate = {
  status: AppointmentStatus;
  consultationMode: ConsultationMode;
  scheduledDate: string | null;
  scheduledTime: string | null;
};

export class AppointmentInputError extends Error {}

export function getAppointmentSearchPattern(value: string): string;
export function getClinicDate(now?: Date): string;
export function getLatestClinicRequestDate(now?: Date): string;
export function isFutureClinicTime(date: string, time: string, now?: Date): boolean;
export function normalizeAppointmentRequest(
  input: AppointmentRequestInput,
  now?: Date,
): NormalizedAppointmentRequest;
export function normalizeAppointmentUpdate(
  input: AppointmentUpdateInput,
  now?: Date,
  existingAppointment?: {
    status: AppointmentStatus;
    scheduledDate: string | null;
    scheduledTime: string | null;
  },
): NormalizedAppointmentUpdate;
export function canChangeAppointmentStatus(
  current: AppointmentStatus,
  next: AppointmentStatus,
): boolean;
