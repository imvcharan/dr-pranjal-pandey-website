import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { LegacySourceContent } from "@/components/legacy-source-content";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";
import { stripFullStopsFromHeading } from "@/lib/heading-text";
import {
  careAreas,
  contactDetails,
  consultationSteps,
  credentials,
  expertise,
} from "@/lib/site-content";
import styles from "./about.module.scss";

const siteUrl = "https://www.drpranjal.com";
const sourcePage = getSitePageBySlug("about-us");

export const metadata: Metadata = sourcePage
  ? getEditorialMetadata(sourcePage)
  : {
      title: "About the Neurosurgeon in New Delhi",
      description:
        "Learn about Dr. Pranjal Pandey's neurosurgical training, areas of expertise and approach to brain, spine and nerve care in Saket, New Delhi.",
      alternates: { canonical: "/about-us/" },
      openGraph: {
        title: "About Dr. Pranjal Pandey",
        description:
          "Explore Dr. Pranjal Pandey's training, clinical focus and approach to neurosurgical care in New Delhi.",
        url: `${siteUrl}/about-us/`,
        siteName: "Dr. Pranjal Pandey",
        locale: "en_IN",
        type: "profile",
        images: [
          {
            url: `${siteUrl}/images/dr-pranjal-pandey.png`,
            alt: "Dr. Pranjal Pandey, neurosurgeon in New Delhi",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: "About Dr. Pranjal Pandey",
        description:
          "Learn about Dr. Pranjal Pandey's neurosurgical training and areas of clinical focus.",
        images: [`${siteUrl}/images/dr-pranjal-pandey.png`],
      },
    };

export default function AboutPage() {
  return (
    <main className={styles.page}>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "About Us", url: `${siteUrl}/about-us` },
        ]}
      />

      <section className={styles.hero} aria-labelledby="about-title">
        <div className="container">
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">About Us</span>
          </nav>

          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>Neurosurgery · Saket, New Delhi</p>
              <h1 id="about-title">About Dr Pranjal Pandey</h1>
              <p className={styles.lead}>
                Neurosurgical care for brain, spine and nerve conditions, guided
                by clear communication and considered clinical decisions.
              </p>
              <p className={styles.heroText}>
                Dr. Pandey sees patients with a range of neurological concerns.
                Consultations focus on understanding symptoms, reviewing
                available reports and discussing appropriate next steps.
              </p>
              <div className={styles.heroActions}>
                <Link className="button button-cyan" href="/contact-us">
                  Request an appointment <span aria-hidden="true">↗</span>
                </Link>
                <Link className={styles.textLink} href="/treatments">
                  Explore treatment guides <span aria-hidden="true">→</span>
                </Link>
              </div>
              <p className={styles.qualificationLine}>
                MBBS <span>·</span> MS (General Surgery) <span>·</span> MCh
                (Neurosurgery)
              </p>
            </div>

            <figure className={styles.profile}>
              <div className={styles.profileImage}>
                <Image
                  src="/images/dr-pranjal-pandey.png"
                  alt="Dr. Pranjal Pandey"
                  fill
                  priority
                  sizes="(max-width: 760px) 85vw, 430px"
                  className={styles.portrait}
                />
              </div>
              <figcaption>
                <strong>Dr. Pranjal Pandey</strong>
                <span>Neurosurgeon · New Delhi</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className={styles.introSection} aria-labelledby="training-title">
        <div className="container">
          <div className={styles.introGrid}>
            <div>
              <p className={styles.sectionEyebrow}>Training &amp; recognition</p>
              <h2 id="training-title">A foundation in neurosurgery</h2>
            </div>
            <p className={styles.sectionIntro}>
              Dr. Pandey completed his MBBS at SNMC, Agra, followed by an MS in
              General Surgery at IPGMER, Kolkata, and an MCh in Neurosurgery at
              IPGMER/BIN, Kolkata. His training informs his work across brain,
              spine and neurological conditions.
            </p>
          </div>

          <div className={styles.credentialGrid}>
            {credentials.map((credential) => (
              <article className={styles.credentialCard} key={credential.label}>
                <span>{credential.label}</span>
                <h3>{stripFullStopsFromHeading(credential.detail)}</h3>
                <p>{credential.note}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={styles.expertiseSection}
        id="expertise"
        aria-labelledby="expertise-title"
      >
        <div className="container">
          <div className={styles.expertiseGrid}>
            <div className={styles.expertiseCopy}>
              <p className={styles.sectionEyebrow}>Clinical focus</p>
              <h2 id="expertise-title">Areas of expertise</h2>
              <p>
                The practice covers a range of brain and spine concerns. The
                right evaluation and treatment options depend on each person’s
                symptoms, findings and clinical assessment.
              </p>
              <Link className={styles.textLink} href="/treatments">
                Browse all treatment guides <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className={styles.expertiseList}>
              {expertise.map((item) => (
                <li key={item}>
                  <span aria-hidden="true">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.conditionsSection} aria-labelledby="conditions-title">
        <div className="container">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.sectionEyebrow}>Learn about care</p>
              <h2 id="conditions-title">Brain, spine &amp; neurological conditions</h2>
            </div>
            <Link className={styles.textLink} href="/treatments">
              View all guides <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className={styles.conditionGrid}>
            {careAreas.map((area) => (
              <Link
                className={styles.conditionCard}
                href={`/${area.slug}`}
                key={area.slug}
              >
                <strong>{area.title}</strong>
                <span>{area.description}</span>
                <span className={styles.cardArrow} aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.visitSection} aria-labelledby="visit-title">
        <div className="container">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.sectionEyebrow}>Planning a consultation</p>
              <h2 id="visit-title">What to expect</h2>
            </div>
            <p className={styles.sectionIntro}>
              A few practical steps can help you prepare for a conversation
              about your care.
            </p>
          </div>
          <div className={styles.visitGrid}>
            {consultationSteps.map((step, index) => (
              <article className={styles.visitCard} key={step.title}>
                <span className={styles.stepNumber}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{stripFullStopsFromHeading(step.title)}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.contactSection} aria-labelledby="contact-title">
        <div className="container">
          <div className={styles.contactCard}>
            <div className={styles.contactCopy}>
              <p className={styles.sectionEyebrow}>Saket · New Delhi</p>
              <h2 id="contact-title">Discuss your next step with the clinic</h2>
              <p>
                Send an appointment request or call the clinic to ask about
                availability. The clinic will contact you to confirm an
                appointment; submitting a request does not book a time slot.
              </p>
              <address>{contactDetails.address}</address>
            </div>
            <div className={styles.contactActions}>
              <Link className="button button-cyan" href="/contact-us">
                Request an appointment <span aria-hidden="true">↗</span>
              </Link>
              <a href={`tel:${contactDetails.phoneTel}`}>
                Call {contactDetails.phoneDisplay}
              </a>
              <a href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>
            </div>
          </div>
          <nav className={styles.relatedLinks} aria-label="More from Dr. Pranjal Pandey">
            <Link href="/">Home</Link>
            <Link href="/blog">Read the blog</Link>
            <Link href="/gallery">View the clinic gallery</Link>
          </nav>
        </div>
      </section>
      <LegacySourceContent slug="about-us" omitImages />
    </main>
  );
}
