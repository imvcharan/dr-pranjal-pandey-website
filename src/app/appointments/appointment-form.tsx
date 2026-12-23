"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { contactDetails } from "@/lib/site-content";
import type { ContactMethod } from "@/lib/appointment-workflows.mjs";
import {
  getClinicDate,
  getLatestClinicRequestDate,
} from "@/lib/appointment-workflows.mjs";
import {
  submitAppointmentRequestAction,
  type AppointmentRequestActionState,
} from "./actions";
import styles from "./appointments.module.scss";

const contactMethodOptions: { value: ContactMethod; label: string }[] = [
  { value: "EMAIL", label: "Email" },
  { value: "CALL", label: "Call" },
  { value: "SMS", label: "SMS" },
  { value: "WHATSAPP", label: "WhatsApp" },
];

export function AppointmentForm({ variant = "page" }: { variant?: "page" | "sidebar" }) {
  const preferredDateRef = useRef<HTMLInputElement>(null);
  const [selectedContactMethods, setSelectedContactMethods] = useState<ContactMethod[]>([]);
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
          clinic will contact you using your selected methods to discuss availability.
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
          <span className={styles.fieldLabel}>
            Full name<span className={styles.requiredMark} aria-hidden="true">*</span>
          </span>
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
          <span className={styles.fieldLabel}>
            Phone number<span className={styles.requiredMark} aria-hidden="true">*</span>
          </span>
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
          <span className={styles.fieldLabel}>
            Email address <span className={styles.optional}>(required if selected)</span>
          </span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required={selectedContactMethods.includes("EMAIL")}
          />
        </label>
        <fieldset className={styles.modeField}>
          <legend>
            Consultation type
            <span className={styles.requiredMark} aria-hidden="true">*</span>
          </legend>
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
          <span className={styles.fieldLabel}>
            Preferred date<span className={styles.requiredMark} aria-hidden="true">*</span>
          </span>
          <input ref={preferredDateRef} name="preferredDate" type="date" required />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>
            Preferred time<span className={styles.requiredMark} aria-hidden="true">*</span>
          </span>
          <input name="preferredTime" type="time" required />
        </label>
      </div>

      <fieldset className={styles.contactMethodField}>
        <legend>
          Preferred contact methods
          <span className={styles.requiredMark} aria-hidden="true">*</span>
          <small>Select all that apply</small>
        </legend>
        <div className={styles.contactMethodOptions}>
          {contactMethodOptions.map((method) => {
            const isSelected = selectedContactMethods.includes(method.value);
            return (
              <label
                className={
                  isSelected
                    ? `${styles.contactMethodOption} ${styles.contactMethodOptionSelected}`
                    : styles.contactMethodOption
                }
                key={method.value}
              >
                <input
                  name="contactMethods"
                  type="checkbox"
                  value={method.value}
                  checked={isSelected}
                  onChange={(event) => {
                    const isChecked = event.currentTarget.checked;
                    setSelectedContactMethods((current) =>
                      isChecked
                        ? [...current, method.value]
                        : current.filter((value) => value !== method.value),
                    );
                  }}
                />
                <span>{method.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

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
        <span className={styles.consentText}>
          I agree that the clinic may contact me about this appointment request
          using the methods selected above.
          <span className={styles.requiredMark} aria-hidden="true">*</span>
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
          ? "Your request is not confirmed until the clinic follows up."
          : "Submitting this form does not book or confirm a time. For urgent help, call the clinic directly."}
      </p>
      {variant === "page" ? (
        <Link className={styles.backLink} href="/">Return to the home page</Link>
      ) : null}
    </form>
  );
}
