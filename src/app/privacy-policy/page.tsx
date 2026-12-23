import type { Metadata } from "next";
import { contactDetails } from "@/lib/site-content";
import {
  appointmentPrivacyNoticeVersion,
  appointmentRequestRetentionDays,
} from "@/lib/appointment-privacy";
import styles from "./privacy-policy.module.scss";

export const metadata: Metadata = {
  title: "Appointment Request Privacy Notice",
  description: "How the clinic uses and retains information submitted through the appointment request form.",
  alternates: { canonical: "/privacy-policy/" },
};

export default function PrivacyPolicyPage() {
  return (
    <main className={styles.page}>
      <article className={styles.container}>
        <p className={styles.eyebrow}>Patient information</p>
        <h1>Appointment request privacy notice</h1>
        <p className={styles.updated}>
          Version {appointmentPrivacyNoticeVersion} · Updated 23 December 2026
        </p>

        <section className={styles.section}>
          <h2>Information you submit</h2>
          <p>
            The appointment form collects your name, phone number, email address when you
            select email contact, the contact methods you select, consultation preference,
            and preferred date and time. Please do not include symptoms, medical reports, or
            other sensitive health information in the form.
          </p>
        </section>

        <section className={styles.section}>
          <h2>How the clinic uses it</h2>
          <p>
            Clinic staff use these details and your selected contact methods to contact you
            about your request and coordinate an appointment. A request is not a confirmed
            appointment; the clinic will follow up using the methods you selected. The site
            also stores a hashed network identifier to limit automated submissions; that
            rate-limit record is removed after 30 days.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Access and storage</h2>
          <p>
            Appointment requests are stored in the clinic website database and are available
            to authorized clinic administrators who manage requests. The information is not
            used for marketing through this website.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Retention</h2>
          <p>
            Requests remain available while they are open. After a request is marked
            completed or cancelled, its appointment details are retained for{" "}
            {appointmentRequestRetentionDays} days from closure and then permanently deleted
            by the retention cleanup. Reopening a cancelled request starts a new retention
            period when it is next completed or cancelled.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Questions or corrections</h2>
          <p>
            Contact the clinic to ask about or request a correction to information submitted
            through this form:
          </p>
          <ul>
            <li><a href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a></li>
            <li><a href={`tel:${contactDetails.phoneTel}`}>{contactDetails.phoneDisplay}</a></li>
          </ul>
        </section>
      </article>
    </main>
  );
}
