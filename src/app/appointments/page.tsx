import type { Metadata } from "next";
import { contactDetails } from "@/lib/site-content";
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
            Share a preferred time and choose how the clinic can reach you. The
            team will follow up to discuss availability before your visit is booked.
          </p>
        </header>
        <div className={styles.columns}>
          <aside className={styles.contactPanel} aria-labelledby="contact-details-title">
            <p className={styles.eyebrow}>Contact details</p>
            <h2 id="contact-details-title">Visit or contact the clinic</h2>
            <p>For appointment questions, reach the team or visit the Saket clinic.</p>
            <div className={styles.contactList}>
              <div className={styles.contactItem}>
                <span className={styles.contactIcon} aria-hidden="true">⌖</span>
                <div>
                  <h3>Address</h3>
                  <address>{contactDetails.address}</address>
                </div>
              </div>
              <div className={styles.contactItem}>
                <span className={styles.contactIcon} aria-hidden="true">☎</span>
                <div>
                  <h3>Phone</h3>
                  <a href={`tel:${contactDetails.phoneTel}`}>{contactDetails.phoneDisplay}</a>
                </div>
              </div>
              <div className={styles.contactItem}>
                <span className={styles.contactIcon} aria-hidden="true">✉</span>
                <div>
                  <h3>Email</h3>
                  <a href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>
                </div>
              </div>
              <div className={styles.contactItem}>
                <span className={styles.contactIcon} aria-hidden="true">◷</span>
                <div>
                  <h3>Working days / hours</h3>
                  <p>{contactDetails.workingHours}</p>
                </div>
              </div>
            </div>
          </aside>
          <section className={styles.formPanel} aria-labelledby="request-form-title">
            <div className={styles.panelHeading}>
              <span className={styles.panelIcon} aria-hidden="true">▦</span>
              <div>
                <h2 id="request-form-title">Request an appointment</h2>
                <p>
                  Fields marked * are required. Select all the ways you are
                  comfortable being contacted.
                </p>
              </div>
            </div>
            <AppointmentForm />
          </section>
        </div>
      </div>
    </main>
  );
}
