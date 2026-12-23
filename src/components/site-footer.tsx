import Image from "next/image";
import Link from "next/link";
import { SocialLinks } from "@/components/social-links";
import { contactDetails } from "@/lib/site-content";

const footerLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about-us/" },
  { label: "Treatments", href: "/treatments/" },
  { label: "FAQs", href: "/faqs" },
  { label: "Patient Stories", href: "/patient-stories" },
  { label: "Blog", href: "/blog/" },
  { label: "Gallery", href: "/gallery/" },
  { label: "Expertise", href: "/about-us#expertise" },
  { label: "Privacy", href: "/privacy-policy/" },
];

type ContactIconKind = "location" | "email" | "phone";

function ContactIcon({ kind }: { kind: ContactIconKind }) {
  if (kind === "location") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2.2" />
      </svg>
    );
  }

  if (kind === "email") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
        <path d="m4.5 7 7.5 6 7.5-6" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="M7.2 3.5H4.8c-.8 0-1.4.6-1.4 1.4 0 8 6.5 14.5 14.5 14.5.8 0 1.4-.6 1.4-1.4v-2.4c0-.7-.5-1.2-1.1-1.4l-3-.7c-.6-.1-1.2.1-1.5.6l-.7.9a11.5 11.5 0 0 1-4-4l.9-.7c.5-.3.7-.9.6-1.5l-.7-3c-.2-.8-.8-1.3-1.6-1.3Z" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand-column">
          <Link className="footer-brand" href="/">
            <Image
              src="/images/dr-pranjal-pandey-logo.png"
              alt=""
              width={495}
              height={631}
              sizes="42px"
              className="footer-brand-mark"
            />
            <span>
              <strong>Dr. Pranjal Pandey</strong>
              <small>NEUROSCIENCES · BRAIN &amp; SPINE CARE</small>
            </span>
          </Link>
          <p>Neurosurgical care guided by expertise, clarity and compassion.</p>
          <SocialLinks placement="footer" />
        </div>
        <div className="footer-column">
          <h2>Quick links</h2>
          {footerLinks.map((item) => (
            <Link href={item.href} key={item.label}>{item.label}</Link>
          ))}
        </div>
        <div className="footer-column footer-contact">
          <h2>Get in touch</h2>
          <div className="footer-contact-list">
            <div className="footer-contact-item">
              <span className="footer-contact-icon"><ContactIcon kind="location" /></span>
              <span className="footer-contact-copy">
                <address>{contactDetails.address}</address>
              </span>
            </div>
            <div className="footer-contact-item">
              <span className="footer-contact-icon"><ContactIcon kind="email" /></span>
              <span className="footer-contact-copy">
                <a href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>
              </span>
            </div>
            <div className="footer-contact-item">
              <span className="footer-contact-icon"><ContactIcon kind="phone" /></span>
              <span className="footer-contact-copy">
                <a href={`tel:${contactDetails.phoneTel}`}>{contactDetails.phoneDisplay}</a>
              </span>
            </div>
          </div>
        </div>
        <div className="footer-appointment">
          <p>Ready to discuss your next step?</p>
          <Link className="button button-cyan" href="/contact-us">
            Book appointment <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© Dr. Pranjal Pandey. All rights reserved.</span>
        <span>Medical information is for general awareness only.</span>
      </div>
    </footer>
  );
}
