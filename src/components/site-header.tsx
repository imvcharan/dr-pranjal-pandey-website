import Image from "next/image";
import Link from "next/link";
import { contactDetails } from "@/lib/site-content";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Treatments", href: "/treatments/" },
  { label: "Blog", href: "/blog/" },
  { label: "Gallery", href: "/gallery/" },
  { label: "About", href: "/#doctor" },
  { label: "Contact", href: "/#contact" },
];

function NavigationLinks() {
  return (
    <>
      {navigation.map((item, index) => (
        <Link
          href={item.href}
          key={item.label}
          className={index === 0 ? "active" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-topbar">
        <div className="container header-topbar-inner">
          <span className="header-topbar-note">SAKET · NEW DELHI</span>
          <a href={`tel:${contactDetails.phoneTel}`}>
            <span aria-hidden="true">↗</span>
            Call {contactDetails.phoneDisplay}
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
          <NavigationLinks />
        </nav>
        <Link className="header-appointment" href="/appointments">
          <span className="appointment-calendar" aria-hidden="true">▦</span>
          Book appointment
        </Link>

        <details className="mobile-navigation">
          <summary aria-label="Open navigation menu">
            <span />
            <span />
          </summary>
          <nav aria-label="Mobile navigation">
            <NavigationLinks />
            <Link className="mobile-call" href="/appointments">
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
