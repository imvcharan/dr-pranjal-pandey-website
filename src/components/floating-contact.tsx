import styles from "./floating-contact.module.scss";
import { contactDetails } from "@/lib/site-content";

export function FloatingContact() {
  const whatsappNumber = contactDetails.phoneTel.replace(/\D/g, "");

  return (
    <aside className={styles.rail} data-floating-contact aria-label="Quick contact">
      <a
        className={`${styles.action} ${styles.call}`}
        href={`tel:${contactDetails.phoneTel}`}
        aria-label={`Call ${contactDetails.phoneDisplay}`}
        title={`Call ${contactDetails.phoneDisplay}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path d="M7.2 3.5H4.8c-.8 0-1.4.6-1.4 1.4 0 8 6.5 14.5 14.5 14.5.8 0 1.4-.6 1.4-1.4v-2.4c0-.7-.5-1.2-1.1-1.4l-3-.7c-.6-.1-1.2.1-1.5.6l-.7.9a11.5 11.5 0 0 1-4-4l.9-.7c.5-.3.7-.9.6-1.5l-.7-3c-.2-.8-.8-1.3-1.6-1.3Z" />
        </svg>
        <span className={styles.label}>Call</span>
      </a>
      <a
        className={`${styles.action} ${styles.whatsapp}`}
        href={`https://wa.me/${whatsappNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Message ${contactDetails.phoneDisplay} on WhatsApp`}
        title={`Message ${contactDetails.phoneDisplay} on WhatsApp`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path d="M20 11.7a8.1 8.1 0 0 1-12 7l-4 1 1-3.9a8.1 8.1 0 1 1 15-4.1Z" />
          <path d="M9.2 8.2c.2-.4.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4 0 .6.4.7 1.1 1.4 1.8 1.8.2.1.4.1.6-.1l.6-.7c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .3-.1.8-.4 1.1-.4.4-1 .6-1.6.6-1 0-2.3-.6-3.6-1.8-1.2-1.1-2-2.5-2-3.5 0-.6.2-1.2.7-1.8Z" />
        </svg>
        <span className={styles.label}>WhatsApp</span>
      </a>
    </aside>
  );
}
