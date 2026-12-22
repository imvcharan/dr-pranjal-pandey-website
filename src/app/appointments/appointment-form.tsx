"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { contactDetails } from "@/lib/site-content";
import {
  getClinicDate,
  getLatestClinicRequestDate,
} from "@/lib/appointment-workflows.mjs";
import {
  submitAppointmentRequestAction,
  type AppointmentRequestActionState,
} from "./actions";
import styles from "./appointments.module.scss";

export function AppointmentForm({ variant = "page" }: { variant?: "page" | "sidebar" }) {
  const preferredDateRef = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<AppointmentRequestActionState, FormData>(
    submitAppointmentRequestAction,
    {},
  );

  useEffect(() => {
    if (preferredDateRef.current) {
      preferredDateRef.current.min = getClinicDate();
      preferredDateRef.current.max = getLatestClinicRequestDate();
    }
  }, []);

  if (state.success) {
    return (
      <div
        className={`${styles.success} ${variant === "sidebar" ? styles.sidebarSuccess : ""}`}
        role="status"
      >
        <span className={styles.successMark} aria-hidden="true">✓</span>
        <h2>Request received</h2>
        <p>
          Your preferred time is a request, not a confirmed appointment. The
          clinic will call you to discuss availability and confirm the visit.
        </p>
        {state.reference ? (
          <p>Your request reference: <strong>{state.reference}</strong></p>
        ) : null}
        <a href={`tel:${contactDetails.phoneTel}`}>
          Need help sooner? Call {contactDetails.phoneDisplay}
        </a>
      </div>
    );
  }

  return (
    <form
      className={`${styles.form} ${variant === "sidebar" ? styles.sidebarForm : ""}`}
      action={action}
    >
      <div className={styles.fieldGrid}>
        <label className={styles.field}>
          Full name
          <input
            name="patientName"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={120}
            required
          />
        </label>
        <label className={styles.field}>
          Phone number
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={32}
            placeholder="+91 88009 24351"
            required
          />
        </label>
        <label className={styles.field}>
          Email address <span>(optional)</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
          />
        </label>
        <fieldset className={styles.modeField}>
          <legend>Consultation type</legend>
          <div className={styles.modeOptions}>
            <label className={styles.modeOption}>
              <input
                type="radio"
                name="consultationMode"
                value="IN_PERSON"
                defaultChecked
                required
              />
              <span>In person</span>
              <small>Saket clinic</small>
            </label>
            <label className={styles.modeOption}>
              <input
                type="radio"
                name="consultationMode"
                value="ONLINE"
                required
              />
              <span>Online</span>
              <small>Consultation</small>
            </label>
          </div>
        </fieldset>
        <label className={styles.field}>
          Preferred date
          <input ref={preferredDateRef} name="preferredDate" type="date" required />
        </label>
        <label className={styles.field}>
          Preferred time
          <input name="preferredTime" type="time" required />
        </label>
      </div>

      <label className={styles.honeypot} aria-hidden="true">
        Leave this field empty
        <input
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </label>

      <label className={styles.consent}>
        <input name="consent" type="checkbox" required />
        <span>
          I agree that the clinic may contact me about this appointment request.
          {" "}See the <Link href="/privacy-policy/">appointment privacy notice</Link>.
          Please do not include medical reports or sensitive health details here.
        </span>
      </label>

      {state.error ? (
        <p className={styles.error} role="alert">{state.error}</p>
      ) : null}

      <button className={styles.submit} type="submit" disabled={pending}>
        {pending
          ? variant === "sidebar" ? "Sending…" : "Sending request…"
          : variant === "sidebar" ? "Send request" : "Request an appointment"}
        <span aria-hidden="true">↗</span>
      </button>
      <p className={styles.disclaimer}>
        {variant === "sidebar"
          ? "Your request is not confirmed until the clinic calls."
          : "Submitting this form does not book or confirm a time. For urgent help, call the clinic directly."}
      </p>
      {variant === "page" ? (
        <Link className={styles.backLink} href="/">Return to the home page</Link>
      ) : null}
    </form>
  );
}
