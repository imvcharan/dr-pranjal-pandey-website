import Link from "next/link";
import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { contactDetails, patientTestimonials } from "@/lib/site-content";
import styles from "../resources.module.scss";

const siteUrl = "https://www.drpranjal.com";

export const metadata: Metadata = {
  title: "Patient Stories",
  description:
    "Learn how patient experiences are treated with care and privacy. Stories are shared only with permission and never as a promise of an individual outcome.",
  alternates: { canonical: "/patient-stories/" },
  openGraph: {
    title: "Patient Stories",
    description:
      "A respectful, consent-first approach to sharing patient experiences.",
    url: `${siteUrl}/patient-stories/`,
    siteName: "Dr. Pranjal Pandey",
    locale: "en_IN",
    type: "website",
  },
};

const sharingPrinciples = [
  {
    title: "Source attributions are preserved",
    description:
      "These four testimonials and their name and city labels are reproduced as shown on the clinic’s previous website. No portraits are displayed.",
  },
  {
    title: "Every experience is individual",
    description:
      "One person’s care journey cannot predict another person’s diagnosis, treatment or outcome.",
  },
  {
    title: "No additional details are added",
    description:
      "We do not add personal details beyond those published on the original site, and we omit its portrait images.",
  },
];

export default function PatientStoriesPage() {
  return (
    <main className={styles.page} data-resource-page>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "Patient Stories", url: `${siteUrl}/patient-stories/` },
        ]}
      />

      <section className={styles.hero} aria-labelledby="stories-title">
        <div className={`container ${styles.heroInner}`}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Patient Stories</span>
          </nav>

          <div className={styles.heroLayout}>
            <div className={styles.heroCopy}>
              <p className={styles.heroEyebrow}>Patient testimonials · shared with care</p>
              <h1 id="stories-title">Every care journey is personal</h1>
              <p className={styles.heroLead}>
                These patient testimonials were previously published on the
                clinic website. Each account is personal and should be read
                with care and respect for privacy.
              </p>
              <div className={styles.heroActions}>
                <Link className="button button-cyan" href="/treatments/">
                  Browse treatment guides <span aria-hidden="true">↗</span>
                </Link>
                <Link className={styles.heroTextLink} href="/faqs">
                  Read common questions <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>

            <aside className={styles.heroPanel} aria-label="Our approach to patient stories">
              <span className={styles.heroPanelIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 20s-7.5-4.4-7.5-10.1A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7.5 2.9C19.5 15.6 12 20 12 20Z" />
                  <path d="M8.5 12h2l1.2-2.2 1.7 4.3 1.2-2.1h1.2" />
                </svg>
              </span>
              <p className={styles.panelEyebrow}>Our standard</p>
              <h2>Trust before promotion</h2>
              <p>
                Patient accounts do not predict another person’s diagnosis,
                treatment or outcome.
              </p>
              <div className={styles.heroPanelActions}>
                <a className={styles.heroPanelLink} href={`tel:${contactDetails.phoneTel}`}>
                  Contact the clinic <span aria-hidden="true">↗</span>
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className={styles.storiesSection} aria-labelledby="story-availability-title">
        <div className="container">
          <div className={styles.storiesGrid}>
            <div className={styles.storyQuotes} aria-labelledby="story-availability-title">
              <div className={styles.storyQuotesHeading}>
                <p className={styles.sectionEyebrow}>Previously published feedback</p>
                <h2 id="story-availability-title">Patient experiences</h2>
              </div>
              {patientTestimonials.map((testimonial, index) => (
                <figure className={styles.storyQuote} key={testimonial.quote}>
                  <span className={styles.storyQuoteMark} aria-hidden="true">“</span>
                  <blockquote>{testimonial.quote}</blockquote>
                  <figcaption>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <strong>{testimonial.name} · {testimonial.location}</strong>
                  </figcaption>
                </figure>
              ))}
            </div>

            <aside className={styles.storiesPrinciples}>
              <p>How we share experiences</p>
              <h2>Respect is part of every story</h2>
              <ol className={styles.principleList}>
                {sharingPrinciples.map((principle, index) => (
                  <li key={principle.title}>
                    <span className={styles.principleNumber}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <strong>{principle.title}</strong>
                      <p>{principle.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>

          <p className={styles.storiesFootnote}>
            These are individual testimonials reproduced from the clinic’s
            previous website. They are not medical advice or a guarantee of
            results. Please do not send medical reports or sensitive health
            details through this website.
          </p>
        </div>
      </section>
    </main>
  );
}
