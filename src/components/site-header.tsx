import Image from "next/image";
import Link from "next/link";
import { SiteNavigationLinks } from "@/components/site-navigation";
import { contactDetails } from "@/lib/site-content";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-topbar">
        <div className="container header-topbar-inner">
          <span className="header-topbar-note">SAKET · NEW DELHI</span>
          <a href={`tel:${contactDetails.phoneTel}`}>
            <span aria-hidden="true">↗</span>
            Call <strong className="header-topbar-number">{contactDetails.phoneDisplay}</strong>
          </a>
        </div>
      </div>
      <div className="container header-main">
        <Link className="brand" href="/" aria-label="Dr. Pranjal Pandey — home">
          <Image
            src="/images/dr-pranjal-pandey-logo.png"
            alt=""
            width={495}
            height={631}
            className="brand-mark"
            priority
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
