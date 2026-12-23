import Image from "next/image";
import Link from "next/link";
import { SocialLinks } from "@/components/social-links";
import { SiteNavigationLinks } from "@/components/site-navigation";
import { contactDetails, whatsappUrl } from "@/lib/site-content";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-topbar">
        <div className="container header-topbar-inner">
          <div className="header-topbar-details">
            <a className="header-topbar-email" href={`mailto:${contactDetails.email}`}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
                <path d="m4.5 7 7.5 6 7.5-6" />
              </svg>
              <span>{contactDetails.email}</span>
            </a>
            <a
              className="header-topbar-whatsapp"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Message ${contactDetails.phoneDisplay} on WhatsApp`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <path d="M20 11.7a8.1 8.1 0 0 1-12 7l-4 1 1-3.9a8.1 8.1 0 1 1 15-4.1Z" />
                <path d="M9.2 8.2c.2-.4.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4 0 .6.4.7 1.1 1.4 1.8 1.8.2.1.4.1.6-.1l.6-.7c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .3-.1.8-.4 1.1-.4.4-1 .6-1.6.6-1 0-2.3-.6-3.6-1.8-1.2-1.1-2-2.5-2-3.5 0-.6.2-1.2.7-1.8Z" />
              </svg>
              <span>{contactDetails.phoneDisplay}</span>
            </a>
            <SocialLinks placement="topbar" />
            <address className="header-topbar-address">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
                <circle cx="12" cy="10" r="2.2" />
              </svg>
              <span className="header-topbar-address-full">{contactDetails.address}</span>
              <span className="header-topbar-address-compact">Saket, New Delhi</span>
            </address>
          </div>
          <a className="header-topbar-call" href={`tel:${contactDetails.phoneTel}`}>
            <span aria-hidden="true">↗</span>
            Call <strong className="header-topbar-number">{contactDetails.phoneDisplay}</strong>
          </a>
        </div>
      </div>
      <div className="container header-main">
        <Link className="brand" href="/">
          <Image
            src="/images/dr-pranjal-pandey-logo.png"
            alt=""
            width={495}
            height={631}
            sizes="43px"
            className="brand-mark"
            preload
          />
          <span className="brand-type">
            <strong>Dr. Pranjal Pandey</strong>
            <small>NEUROSCIENCES · BRAIN &amp; SPINE CARE</small>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Main navigation">
          <SiteNavigationLinks />
        </nav>
        <Link className="header-appointment" href="/contact-us">
          <span className="appointment-calendar" aria-hidden="true">▦</span>
          Book appointment
        </Link>

        <details className="mobile-navigation">
          <summary aria-label="Open navigation menu">
            <span />
            <span />
          </summary>
          <nav aria-label="Mobile navigation">
            <SiteNavigationLinks />
            <Link className="mobile-call" href="/contact-us">
              Request an appointment
            </Link>
            <a className="mobile-call" href={`tel:${contactDetails.phoneTel}`}>
              Call the clinic
            </a>
          </nav>
        </details>
      </div>
    </header>
  );
}
