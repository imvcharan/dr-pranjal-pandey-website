import Link from "next/link";
import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { contactDetails, homeFaqs } from "@/lib/site-content";
import styles from "../resources.module.scss";

const siteUrl = "https://www.drpranjal.com";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about appointments, clinic visits and brain, spine and neurological care at Dr. Pranjal Pandey's practice in New Delhi.",
  alternates: { canonical: "/faqs/" },
  openGraph: {
    title: "Frequently Asked Questions",
    description:
      "Find practical information about appointments, clinic visits and care guides.",
    url: `${siteUrl}/faqs/`,
    siteName: "Dr. Pranjal Pandey",
    locale: "en_IN",
    type: "website",
  },
};

const faqGroups = [
  {
    id: "faq-appointments",
    title: "Appointments",
    questions: [
      homeFaqs[0],
      homeFaqs[1],
      homeFaqs[2],
      {
        question: "What happens after I submit an appointment request?",
        answer:
          "The form sends a request, not a confirmed booking. The clinic will call to discuss availability and confirm the visit.",
      },
    ],
  },
  {
    id: "faq-clinic",
    title: "Clinic details",
    questions: [
      {
        question: "Where is the clinic located?",
        answer: contactDetails.address,
      },
      {
        question: "Should I attach reports or medical details to the request form?",
        answer:
          "No. Please do not include medical reports or sensitive health details in the appointment request. Use the form to share your contact details and preferred appointment time.",
      },
    ],
  },
  {
    id: "faq-care",
    title: "Care information",
    questions: [
      homeFaqs[3],
      {
        question: "Does a neurosurgical consultation mean surgery is needed?",
        answer:
          "Not necessarily. The appropriate next step depends on an individual clinical assessment. Website information cannot determine whether a person needs surgery.",
      },
      {
        question: "Can I receive a diagnosis through this website?",
        answer:
          "No. This website provides general information and an appointment request form. Diagnosis and treatment advice require an appropriate clinical assessment.",
      },
      {
        question: "What should I do if I need urgent medical help?",
        answer:
          "For a sudden or severe medical problem, seek urgent in-person or emergency care now. Do not wait for a website request, email or routine appointment.",
      },
    ],
  },
];

const faqStructuredData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqGroups.flatMap((group) =>
    group.questions.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  ),
};

const questionCount = faqGroups.reduce(
  (count, group) => count + group.questions.length,
  0,
);

export default function FAQsPage() {
  return (
    <main className={styles.page} data-resource-page>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "FAQs", url: `${siteUrl}/faqs/` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />

      <section className={styles.hero} aria-labelledby="faq-title">
        <div className={`container ${styles.heroInner}`}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">FAQs</span>
          </nav>

          <div className={styles.heroLayout}>
            <div className={styles.heroCopy}>
              <p className={styles.heroEyebrow}>Clear answers · practical guidance</p>
              <h1 id="faq-title">Answers for your next step</h1>
              <p className={styles.heroLead}>
                Find practical information about appointments, clinic visits
                and the care topics covered on this website.
              </p>
              <div className={styles.heroActions}>
                <Link className="button button-cyan" href="/appointments">
                  Request an appointment <span aria-hidden="true">↗</span>
                </Link>
                <a className={styles.heroTextLink} href={`tel:${contactDetails.phoneTel}`}>
                  Call {contactDetails.phoneDisplay}
                </a>
              </div>
            </div>

            <aside className={styles.heroPanel} aria-label="Contact the clinic">
              <span className={styles.heroPanelIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M4 5.5h16v11H9l-5 3v-14Z" />
                  <path d="M8 9h8M8 13h5" />
                </svg>
              </span>
              <p className={styles.panelEyebrow}>Need a direct answer</p>
              <h2>Speak with the clinic</h2>
              <p>
                For current availability or appointment arrangements, contact
                the clinic directly.
              </p>
              <div className={styles.heroPanelActions}>
                <a className={styles.heroPanelLink} href={`tel:${contactDetails.phoneTel}`}>
                  {contactDetails.phoneDisplay} <span aria-hidden="true">↗</span>
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className={styles.contentSection} aria-labelledby="faq-list-title">
        <div className={`container ${styles.faqLayout}`}>
          <aside className={styles.faqAside}>
            <div className={styles.faqTopicCard}>
              <p>Browse by topic</p>
              <nav className={styles.faqTopics} aria-label="FAQ topics">
                {faqGroups.map((group, index) => (
                  <a href={`#${group.id}`} key={group.id}>
                    {group.title}
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </a>
                ))}
              </nav>
            </div>
            <div className={styles.faqAsideNote}>
              <p>A useful reminder</p>
              <p>
                Online information is general and cannot replace an individual
                clinical assessment.
              </p>
            </div>
          </aside>

          <div className={styles.faqContent}>
            <div className={styles.sectionHeading}>
              <div>
                <p className={styles.sectionEyebrow}>The details that help</p>
                <h2 className={styles.sectionTitle} id="faq-list-title">
                  Frequently asked questions
                </h2>
              </div>
              <span className={styles.sectionCount}>
                <strong>{String(questionCount).padStart(2, "0")}</strong> answers
              </span>
            </div>

            {faqGroups.map((group, groupIndex) => (
              <section
                className={styles.faqGroup}
                id={group.id}
                key={group.id}
                aria-labelledby={`${group.id}-title`}
              >
                <h3 className={styles.faqGroupHeading} id={`${group.id}-title`}>
                  <span>{String(groupIndex + 1).padStart(2, "0")}</span>
                  {group.title}
                </h3>
                <div className={styles.faqList}>
                  {group.questions.map((faq, questionIndex) => (
                    <details
                      className={styles.faqItem}
                      key={faq.question}
                      open={groupIndex === 0 && questionIndex === 0}
                    >
                      <summary className={styles.faqQuestion}>
                        <span>{faq.question}</span>
                        <span className={styles.faqToggle} aria-hidden="true">+</span>
                      </summary>
                      <p className={styles.faqAnswer}>{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}

            <aside className={styles.faqCta}>
              <div>
                <h2>Still have questions?</h2>
                <p>
                  The clinic can help with appointment availability and
                  practical visit information.
                </p>
              </div>
              <Link className="button button-cyan" href="/appointments">
                Contact the clinic <span aria-hidden="true">↗</span>
              </Link>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
