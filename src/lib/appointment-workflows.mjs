const consultationModes = new Set(["IN_PERSON", "ONLINE"]);
export const contactMethodOptions = ["EMAIL", "CALL", "SMS", "WHATSAPP"];
const contactMethods = new Set(contactMethodOptions);
const appointmentStatuses = new Set([
  "PENDING",
  "CONTACTED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
]);

export class AppointmentInputError extends Error {}

function stringValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function getAppointmentSearchPattern(value) {
  return `${stringValue(value).replace(/[\\%_]/g, "\\$&")}%`;
}

function clinicClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

export function getClinicDate(now = new Date()) {
  return clinicClock(now).date;
}

export function getLatestClinicRequestDate(now = new Date()) {
  const maximumDate = new Date(`${getClinicDate(now)}T00:00:00.000Z`);
  maximumDate.setUTCDate(maximumDate.getUTCDate() + 90);
  return maximumDate.toISOString().slice(0, 10);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isFutureClinicTime(date, time, now = new Date()) {
  const current = clinicClock(now);
  return date > current.date || (date === current.date && time > current.time);
}

function validPhone(value) {
  const phone = value.replace(/[\s().-]/g, "");
  if (!/^(?:\+?[1-9]\d{7,14}|0\d{10}|[1-9]\d{9})$/.test(phone)) {
    throw new AppointmentInputError("Enter a valid phone number, including the country code if needed.");
  }
  return phone;
}

function validEmail(value) {
  if (!value) {
    return null;
  }
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new AppointmentInputError("Enter a valid email address or leave it blank.");
  }
  return value;
}

export function normalizeAppointmentRequest(input, now = new Date()) {
  const patientName = stringValue(input.patientName);
  const email = stringValue(input.email);
  const consultationMode = stringValue(input.consultationMode);
  const preferredDate = stringValue(input.preferredDate);
  const preferredTime = stringValue(input.preferredTime);
  const submittedContactMethods = Array.isArray(input.contactMethods)
    ? input.contactMethods.map(stringValue)
    : [stringValue(input.contactMethods)].filter(Boolean);
  const selectedContactMethods = [...new Set(submittedContactMethods)];

  if (patientName.length < 2 || patientName.length > 120) {
    throw new AppointmentInputError("Enter your name (2 to 120 characters).");
  }
  if (stringValue(input.phone).length > 32) {
    throw new AppointmentInputError("Phone number must be no more than 32 characters.");
  }
  if (!consultationModes.has(consultationMode)) {
    throw new AppointmentInputError("Choose in-person or online consultation.");
  }
  if (
    selectedContactMethods.length === 0 ||
    selectedContactMethods.some((method) => !contactMethods.has(method))
  ) {
    throw new AppointmentInputError("Select at least one valid contact method.");
  }
  if (!isValidDate(preferredDate) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(preferredTime)) {
    throw new AppointmentInputError("Choose a valid preferred date and time.");
  }
  if (!isFutureClinicTime(preferredDate, preferredTime, now)) {
    throw new AppointmentInputError("Choose a future date and time in India Standard Time.");
  }
  if (preferredDate > getLatestClinicRequestDate(now)) {
    throw new AppointmentInputError("Choose a preferred date within the next 90 days.");
  }
  if (input.consent !== true) {
    throw new AppointmentInputError("Please agree to be contacted about this appointment request.");
  }

  const normalizedEmail = validEmail(email);
  if (selectedContactMethods.includes("EMAIL") && !normalizedEmail) {
    throw new AppointmentInputError("Enter an email address to select email contact.");
  }

  return {
    patientName,
    phone: validPhone(stringValue(input.phone)),
    email: normalizedEmail,
    contactMethods: contactMethodOptions.filter((method) =>
      selectedContactMethods.includes(method),
    ),
    consultationMode,
    preferredDate,
    preferredTime,
  };
}

export function normalizeAppointmentUpdate(input, now = new Date(), existingAppointment) {
  const status = stringValue(input.status);
  const consultationMode = stringValue(input.consultationMode);
  if (!appointmentStatuses.has(status)) {
    throw new AppointmentInputError("Choose a valid appointment status.");
  }
  if (!consultationModes.has(consultationMode)) {
    throw new AppointmentInputError("Choose a valid consultation type.");
  }

  if (status !== "CONFIRMED") {
    return { status, consultationMode, scheduledDate: null, scheduledTime: null };
  }

  const scheduledDate = stringValue(input.scheduledDate);
  const scheduledTime = stringValue(input.scheduledTime);
  if (!isValidDate(scheduledDate) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(scheduledTime)) {
    throw new AppointmentInputError("A confirmed appointment needs a valid scheduled date and time.");
  }
  const keepsExistingConfirmedTime =
    existingAppointment?.status === "CONFIRMED" &&
    existingAppointment.scheduledDate === scheduledDate &&
    existingAppointment.scheduledTime === scheduledTime;
  if (!isFutureClinicTime(scheduledDate, scheduledTime, now) && !keepsExistingConfirmedTime) {
    throw new AppointmentInputError("A new confirmed appointment must be in the future (India Standard Time).");
  }

  return { status, consultationMode, scheduledDate, scheduledTime };
}

export function canChangeAppointmentStatus(current, next) {
  const transitions = {
    PENDING: ["PENDING", "CONTACTED", "CONFIRMED", "CANCELLED"],
    CONTACTED: ["PENDING", "CONTACTED", "CONFIRMED", "CANCELLED"],
    CONFIRMED: ["CONFIRMED", "COMPLETED", "CANCELLED"],
    COMPLETED: ["COMPLETED"],
    CANCELLED: ["CANCELLED", "PENDING", "CONTACTED", "CONFIRMED"],
  };
  return transitions[current]?.includes(next) ?? false;
}
