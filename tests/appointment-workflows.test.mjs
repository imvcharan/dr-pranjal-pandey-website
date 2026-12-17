import test from "node:test";
import assert from "node:assert/strict";
import {
  AppointmentInputError,
  canChangeAppointmentStatus,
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
    consultationMode: "IN_PERSON",
    preferredDate: "2026-12-18",
    preferredTime: "09:30",
  });
});

test("rejects past or malformed preferred appointment times", () => {
  assert.throws(
    () => normalizeAppointmentRequest(
      {
        patientName: "Sam Patient",
        phone: "8800924351",
        email: "",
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
