import Image from "next/image";
import Link from "next/link";
import {
  careAreas,
  contactDetails,
  credentials,
  googleBusinessProfile,
} from "@/lib/site-content";
import { stripFullStopsFromHeading } from "@/lib/heading-text";

export function DoctorProfileSection({ id }: { id?: string }) {
  const sectionPrefix = id ?? "treatment-doctor";
  const titleId = `${sectionPrefix}-title`;

  return (
    <section
      className="treatment-doctor-section"
      id={id}
      aria-labelledby={titleId}
    >
      <div className="container treatment-doctor-card">
        <div className="treatment-doctor-profile">
          <div className="treatment-doctor-photo">
            <Image
              src="/images/dr-pranjal-pandey.png"
              alt="Dr. Pranjal Pandey"
              fill
              sizes="(max-width: 700px) 110px, (max-width: 900px) 230px, 320px"
            />
          </div>
          <div className="treatment-doctor-copy">
            <p className="treatment-doctor-eyebrow">Meet your neurosurgeon</p>
            <h2 id={titleId}>Dr. Pranjal Pandey</h2>
            <p className="treatment-doctor-role">Neurosurgeon · New Delhi</p>
            <p className="treatment-doctor-credentials">
              MBBS · MS (General Surgery) · MCh Neurosurgery
            </p>
          </div>
          <div
            className="treatment-doctor-contact"
            aria-label="Clinic contact details"
          >
            <a href={`tel:${contactDetails.phoneTel}`}>
              <span aria-hidden="true">☎</span>
              <span>
                <small>Call the clinic</small>
                <strong>{contactDetails.phoneDisplay}</strong>
              </span>
            </a>
            <a href={`mailto:${contactDetails.email}`}>
              <span aria-hidden="true">✉</span>
              <span>
                <small>Email</small>
                <strong>{contactDetails.email}</strong>
              </span>
            </a>
            <Link href="/contact-us">
              <span aria-hidden="true">⌖</span>
              <span>
                <small>Clinic location</small>
                <strong>Saket, New Delhi</strong>
              </span>
            </Link>
          </div>
          <Link className="treatment-doctor-cta" href="/appointments">
            Request an appointment <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="treatment-doctor-overview">
          <header className="treatment-doctor-overview-heading">
            <div>
              <p className="treatment-doctor-eyebrow">Professional profile</p>
              <h3>Setting the Standard in NeuroHealth</h3>
            </div>
            <span>Brain · Spine · Neurosurgery</span>
          </header>

          <section
            className="treatment-doctor-rating"
            aria-label="Google Business Profile rating"
          >
            <div className="treatment-doctor-rating-score">
              <strong>{googleBusinessProfile.rating.toFixed(1)}</strong>
              <span
                role="img"
                aria-label={`${googleBusinessProfile.rating} out of 5 stars`}
              >
                ★★★★★
              </span>
              <small>{googleBusinessProfile.reviewCount} Google reviews</small>
            </div>
            <div className="treatment-doctor-rating-copy">
              <p className="treatment-doctor-panel-eyebrow">Google rating</p>
              <h4>Patient reviews</h4>
              <p>
                Rated {googleBusinessProfile.rating.toFixed(1)} out of 5 from{" "}
                {googleBusinessProfile.reviewCount} Google reviews.
              </p>
              <div className="treatment-doctor-rating-actions">
                <a
                  href={googleBusinessProfile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read Google reviews <span aria-hidden="true">↗</span>
                </a>
                <a
                  className="treatment-doctor-rate-link"
                  href={googleBusinessProfile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Rate Dr. Pranjal <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </section>

          <div
            className="treatment-doctor-metrics"
            aria-label="Professional highlights"
          >
            <div>
              <strong>10+</strong>
              <span>years&apos; experience</span>
            </div>
            <div>
              <strong>MCh</strong>
              <span>Neurosurgery</span>
            </div>
            <div>
              <strong>{String(careAreas.length).padStart(2, "0")}</strong>
              <span>listed care areas</span>
            </div>
          </div>

          <div className="treatment-doctor-detail-grid">
            <section
              className="treatment-doctor-detail-panel"
              aria-labelledby={`${sectionPrefix}-visits-title`}
            >
              <p className="treatment-doctor-panel-eyebrow">
                Consultation topics
              </p>
              <h4 id={`${sectionPrefix}-visits-title`}>Why patients visit</h4>
              <div className="treatment-doctor-visit-summary">
                <div
                  className="treatment-doctor-visit-wheel"
                  aria-hidden="true"
                >
                  <span>
                    <strong>{String(careAreas.length).padStart(2, "0")}</strong>
                    <small>care areas</small>
                  </span>
                </div>
                <ul className="treatment-doctor-visit-list">
                  {careAreas.map((area) => (
                    <li key={area.slug}>
                      <span aria-hidden="true" />
                      {area.title}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="treatment-doctor-visit-note">
                Clinic-listed care areas, not ranked by visit volume.
              </p>
            </section>

            <section
              className="treatment-doctor-detail-panel"
              aria-labelledby={`${sectionPrefix}-training-title`}
            >
              <p className="treatment-doctor-panel-eyebrow">
                Training &amp; recognition
              </p>
              <h4 id={`${sectionPrefix}-training-title`}>
                Professional milestones
              </h4>
              <ul className="treatment-doctor-credential-list">
                {credentials.map((credential) => (
                  <li key={credential.label}>
                    <span>{credential.label}</span>
                    <div>
                      <strong>
                        {stripFullStopsFromHeading(credential.detail)}
                      </strong>
                      <small>{credential.note}</small>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
