import test from "node:test";
import assert from "node:assert/strict";
import {
  AppointmentInputError,
  canChangeAppointmentStatus,
  getAppointmentSearchPattern,
  getLatestClinicRequestDate,
  normalizeAppointmentRequest,
  normalizeAppointmentUpdate,
} from "../src/lib/appointment-workflows.mjs";

const now = new Date("2026-12-17T15:00:00.000Z");

test("normalizes a patient request without retaining optional empty email", () => {
  const request = normalizeAppointmentRequest(
    {
      patientName: "  Sam Patient ",
      phone: "+91 88009 24351",
      email: " ",
      contactMethods: ["WHATSAPP", "CALL", "CALL"],
      consultationMode: "IN_PERSON",
      preferredDate: "2026-12-18",
      preferredTime: "09:30",
      consent: true,
    },
    now,
  );

  assert.deepEqual(request, {
    patientName: "Sam Patient",
    phone: "+918800924351",
    email: null,
    contactMethods: ["CALL", "WHATSAPP"],
    consultationMode: "IN_PERSON",
    preferredDate: "2026-12-18",
    preferredTime: "09:30",
  });
});

test("requires explicit consent and escapes appointment search prefixes", () => {
  assert.throws(
    () => normalizeAppointmentRequest(
      {
        patientName: "Sam Patient",
        phone: "8800924351",
        email: "",
        contactMethods: ["CALL"],
        consultationMode: "IN_PERSON",
        preferredDate: "2026-12-18",
        preferredTime: "09:30",
        consent: false,
      },
      now,
    ),
    /agree to be contacted/,
  );
  assert.equal(getAppointmentSearchPattern("  Sam%_\\ "), "Sam\\%\\_\\\\%");
});

test("rejects past or malformed preferred appointment times", () => {
  assert.throws(
    () => normalizeAppointmentRequest(
      {
        patientName: "Sam Patient",
        phone: "8800924351",
        email: "",
        contactMethods: ["CALL"],
        consultationMode: "ONLINE",
        preferredDate: "2026-12-17",
        preferredTime: "20:00",
        consent: true,
      },
      now,
    ),
    AppointmentInputError,
  );
  assert.throws(
    () => normalizeAppointmentRequest(
      {
        patientName: "Sam Patient",
        phone: "not-a-phone",
        email: "",
        contactMethods: ["CALL"],
        consultationMode: "ONLINE",
        preferredDate: "2026-12-18",
        preferredTime: "09:30",
        consent: true,
      },
      now,
    ),
    AppointmentInputError,
  );
});

test("limits patient requests to 90 days ahead using the clinic timezone", () => {
  const lastAllowedDate = getLatestClinicRequestDate(now);
  assert.equal(lastAllowedDate, "2027-03-17");

  assert.doesNotThrow(
    () => normalizeAppointmentRequest(
      {
        patientName: "Sam Patient",
        phone: "8800924351",
        email: "",
        contactMethods: ["CALL"],
        consultationMode: "IN_PERSON",
        preferredDate: lastAllowedDate,
        preferredTime: "10:00",
        consent: true,
      },
      now,
    ),
  );
  assert.throws(
    () => normalizeAppointmentRequest(
      {
        patientName: "Sam Patient",
        phone: "8800924351",
        email: "",
        contactMethods: ["CALL"],
        consultationMode: "IN_PERSON",
        preferredDate: "2027-03-18",
        preferredTime: "10:00",
        consent: true,
      },
      now,
    ),
    /within the next 90 days/,
  );
});

test("requires a valid contact method and an email address when email is selected", () => {
  const request = {
    patientName: "Sam Patient",
    phone: "8800924351",
    email: "",
    contactMethods: ["EMAIL"],
    consultationMode: "IN_PERSON",
    preferredDate: "2026-12-18",
    preferredTime: "10:00",
    consent: true,
  };

  assert.throws(
    () => normalizeAppointmentRequest({ ...request, contactMethods: [] }, now),
    /Select at least one valid contact method/,
  );
  assert.throws(
    () => normalizeAppointmentRequest({ ...request, contactMethods: ["FAX"] }, now),
    /Select at least one valid contact method/,
  );
  assert.throws(
    () => normalizeAppointmentRequest(request, now),
    /Enter an email address to select email contact/,
  );
});

test("requires a future confirmed slot and keeps supported status transitions", () => {
  assert.throws(
    () => normalizeAppointmentUpdate(
      {
        status: "CONFIRMED",
        consultationMode: "ONLINE",
        scheduledDate: "",
        scheduledTime: "",
      },
      now,
    ),
    AppointmentInputError,
  );
  assert.deepEqual(
    normalizeAppointmentUpdate(
      {
        status: "CONFIRMED",
        consultationMode: "ONLINE",
        scheduledDate: "2026-12-18",
        scheduledTime: "10:00",
      },
      now,
    ),
    {
      status: "CONFIRMED",
      consultationMode: "ONLINE",
      scheduledDate: "2026-12-18",
      scheduledTime: "10:00",
    },
  );
  assert.equal(canChangeAppointmentStatus("PENDING", "CONTACTED"), true);
  assert.equal(canChangeAppointmentStatus("CONFIRMED", "COMPLETED"), true);
  assert.equal(canChangeAppointmentStatus("COMPLETED", "PENDING"), false);
});

test("keeps an existing past confirmed slot when editing other appointment details", () => {
  const existing = {
    status: "CONFIRMED",
    scheduledDate: "2026-12-17",
    scheduledTime: "14:00",
  };
  assert.deepEqual(
    normalizeAppointmentUpdate(
      {
        status: "CONFIRMED",
        consultationMode: "ONLINE",
        scheduledDate: existing.scheduledDate,
        scheduledTime: existing.scheduledTime,
      },
      now,
      existing,
    ),
    {
      status: "CONFIRMED",
      consultationMode: "ONLINE",
      scheduledDate: existing.scheduledDate,
      scheduledTime: existing.scheduledTime,
    },
  );
  assert.throws(
    () => normalizeAppointmentUpdate(
      {
        status: "CONFIRMED",
        consultationMode: "ONLINE",
        scheduledDate: "2026-12-17",
        scheduledTime: "13:00",
      },
      now,
      existing,
    ),
    AppointmentInputError,
  );
});
