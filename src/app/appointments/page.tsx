import type { Metadata } from "next";
import { LegacySourceContent } from "@/components/legacy-source-content";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";
import { AppointmentForm } from "./appointment-form";
import styles from "./appointments.module.scss";

const sourcePage = getSitePageBySlug("contact-us");

export const metadata: Metadata = sourcePage
  ? getEditorialMetadata(sourcePage)
  : {
      title: "Contact Dr. Pranjal Pandey | Book Appointment with Neurosurgeon in Delhi",
      description:
        "Need expert care for spine or brain issues? Contact Dr. Pranjal Pandey – top neurosurgeon in Delhi. Book your consultation online or visit the clinic.",
      alternates: { canonical: "/contact-us/" },
    };

export default function AppointmentsPage() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.heading}>
          <p className={styles.eyebrow}>Clinic appointment request</p>
          <h1>Plan a conversation with the clinic</h1>
          <p>
            Share a preferred time and how you would like to consult. The clinic
            will call to confirm availability before your appointment is booked.
          </p>
        </header>
        <div className={styles.columns}>
          <section className={styles.formPanel} aria-labelledby="request-form-title">
            <div className={styles.panelHeading}>
              <span className={styles.panelIcon} aria-hidden="true">▦</span>
              <div>
                <h2 id="request-form-title">Request an appointment</h2>
                <p>Fields marked required help the clinic get back to you.</p>
              </div>
            </div>
            <AppointmentForm />
          </section>
          <aside className={styles.contactPanel}>
            <p className={styles.eyebrow}>Prefer to speak directly?</p>
            <h2>Call the clinic</h2>
            <p>
              The team can discuss current availability and help you choose the
              right consultation option.
            </p>
            <a href="tel:+918800924351">+91 88009 24351</a>
            <span>NeuroMind TMS Center · Saket, New Delhi</span>
          </aside>
        </div>
      </div>
      <LegacySourceContent slug="contact-us" omitImages />
    </main>
  );
}
