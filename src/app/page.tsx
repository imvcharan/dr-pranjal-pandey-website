import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CertificateCarousel } from "@/components/certificate-carousel";
import { DoctorProfileSection } from "@/components/doctor-profile-section";
import { EditorialCard } from "@/components/editorial-card";
import { SiteLoading } from "@/components/site-loading";
import { listPublicEditorialEntries } from "@/lib/editorial-data";
import { stripFullStopsFromHeading } from "@/lib/heading-text";
import {
  careAreas,
  contactDetails,
  consultationSteps,
  credentials,
  achievementCertificates,
  featuredVideos,
  homeFaqs,
  patientTestimonials,
} from "@/lib/site-content";

type CareIconKind = (typeof careAreas)[number]["icon"];

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M3.5 10h12m-5-5 5 5-5 5" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <rect x="3.5" y="5" width="17" height="16" rx="2" />
      <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17M8 13h3v3H8zM14 13h3" />
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}

function ExpertiseIcon({ kind }: { kind: "brain" | "spine" | "care" }) {
  if (kind === "brain") {
    return (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path d="M20 8c-2.3-3.1-7.5-2-8 2.1-4.7-.2-6.7 5.7-3.3 8.6-2.5 3.8.4 8.7 4.9 8.4.8 4.1 5.6 5.6 8.4 2.6V9.1A5.2 5.2 0 0 0 20 8Z" />
        <path d="M20 8c2.3-3.1 7.5-2 8 2.1 4.7-.2 6.7 5.7 3.3 8.6 2.5 3.8-.4 8.7-4.9 8.4-.8 4.1-5.6 5.6-8.4 2.6V9.1A5.2 5.2 0 0 1 20 8Z" />
        <path d="M12 14c2 0 2.7 1.6 2.2 3.1m.5 6.7c2.4-.4 3.3-2.2 2.6-4.1m8.7-5.7c-2 0-2.7 1.6-2.2 3.1m-.5 6.7c-2.4-.4-3.3-2.2-2.6-4.1" />
      </svg>
    );
  }

  if (kind === "spine") {
    return (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path d="M20 5v30" />
        <path d="M15.5 8.5c2-1.5 7-1.5 9 0l-1 3.3h-7l-1-3.3Zm0 7c2-1.5 7-1.5 9 0l-1 3.3h-7l-1-3.3Zm0 7c2-1.5 7-1.5 9 0l-1 3.3h-7l-1-3.3Zm0 7c2-1.5 7-1.5 9 0l-1 3.3h-7l-1-3.3Z" />
        <path d="m15 10-4 1m14-1 4 1m-14 6-4 1m14-1 4 1m-14 6-4 1m14-1 4 1" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
      <path d="M20 34s-13-7.6-13-17a7.3 7.3 0 0 1 13-4.5A7.3 7.3 0 0 1 33 17c0 9.4-13 17-13 17Z" />
      <path d="M10 20h5l2.2-4.5 4.2 9 2.1-4.5H30" />
    </svg>
  );
}

function CareIcon({ kind }: { kind: CareIconKind }) {
  if (kind === "brain") {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
        <path d="M32 12c-3.4-4.2-10.5-2.5-11.2 3.2-6.8-.3-9.7 8.1-4.8 12.3-3.6 5.5.6 12.5 7.1 12.1 1.2 5.9 8.1 8 12.2 3.7V13.6c-1.2-.8-2.3-1.4-3.3-1.6Z" />
        <path d="M32 12c3.4-4.2 10.5-2.5 11.2 3.2 6.8-.3 9.7 8.1 4.8 12.3 3.6 5.5-.6 12.5-7.1 12.1-1.2 5.9-8.1 8-12.2 3.7V13.6c1.2-.8 2.3-1.4 3.3-1.6Z" />
        <path d="M20 23c3 .3 4.2 2.4 3.3 5.1m1.3 7.2c3.1-.6 4.4-2.8 3.7-5.6m15-6.7c-3 .3-4.2 2.4-3.3 5.1m-1.3 7.2c-3.1-.6-4.4-2.8-3.7-5.6" />
      </svg>
    );
  }

  if (kind === "spine") {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
        <path d="M32 8v48" />
        <path d="M25 12c3-2 11-2 14 0l-1.4 5h-11.2L25 12Zm0 10c3-2 11-2 14 0l-1.4 5h-11.2L25 22Zm0 10c3-2 11-2 14 0l-1.4 5h-11.2L25 32Zm0 10c3-2 11-2 14 0l-1.4 5h-11.2L25 42Zm0 8c3-2 11-2 14 0l-1.4 5h-11.2L25 50Z" />
        <path d="m25 14-7 2m21-2 7 2m-21 8-7 2m21-2 7 2m-21 8-7 2m21-2 7 2" />
      </svg>
    );
  }

  if (kind === "stroke") {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
        <path d="M32 10c-10.5 0-19 8.3-19 18.5S21.5 49 32 49s19-10.3 19-20.5S42.5 10 32 10Z" />
        <path d="M32 49v7m-7 0h14M21 25c4-5 7-4 10 0s6 5 12 0m-23 8c4-5 7-4 10 0s6 5 12 0" />
        <circle cx="32" cy="29" r="3" />
      </svg>
    );
  }

  if (kind === "epilepsy") {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
        <path d="M8 33h10l5-12 8 24 7-18 5 8h13" />
        <path d="M13 14h38M13 51h38" opacity=".45" />
        <circle cx="31" cy="33" r="22" />
      </svg>
    );
  }

  if (kind === "headache") {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
        <path d="M33 11c-11 0-19 8-19 19v13c0 2.2 1.8 4 4 4h7v7h16v-9c6-4 10-10 10-17 0-10-8-17-18-17Z" />
        <path d="m32 18-4 8 7 3-5 8m14-15 3-4m-3 15 5 2" />
        <circle cx="33" cy="30" r="17" opacity=".35" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
      <path d="M32 53V34m0 0L17 19m15 15 15-15M32 34l-12 8m12-8 12 8" />
      <path d="M17 19c-4-4-9 2-5 6l5 5 5-5c4-4-1-10-5-6Zm30 0c-4-4-9 2-5 6l5 5 5-5c4-4-1-10-5-6Z" />
      <circle cx="32" cy="33" r="4" />
      <circle cx="20" cy="43" r="3" />
      <circle cx="44" cy="43" r="3" />
      <path d="M24 55h16" />
    </svg>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <SiteLoading
          title="Preparing your clinic visit"
          message="Fetching the latest clinic information."
        />
      }
    >
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const entries = await listPublicEditorialEntries();
  const blogPosts = entries.filter((entry) => entry.type === "post");
  const professionalDevelopmentCount = achievementCertificates.filter(
    (certificate) => certificate.category === "Professional development",
  ).length;
  const recognitionCount = achievementCertificates.filter(
    (certificate) => certificate.category === "Recognition",
  ).length;
  const qualificationLabels = credentials
    .filter((credential) => ["MBBS", "MS", "MCh"].includes(credential.label))
    .map((credential) => credential.label)
    .join(" · ");
  const certificateHighlights = [
    { title: "Medical qualifications", detail: qualificationLabels },
    {
      title: "Professional development",
      detail: `${professionalDevelopmentCount} certificates`,
    },
    {
      title: "Recognition",
      detail: `${recognitionCount} featured ${recognitionCount === 1 ? "award" : "awards"}`,
    },
  ];

  return (
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <video
          className="hero-background-video"
          aria-hidden="true"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/images/hero-surgical-care-poster.jpg"
        >
          <source src="/videos/hero-surgical-care.mp4" type="video/mp4" />
        </video>
        <div className="hero-background-glow" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker">
              <span className="kicker-line" />
              Neurosciences · Brain &amp; Spine Care
            </p>
            <h1 id="hero-title">
              Advanced
              <br />
              Brain &amp; Spine Care
              <span>Guided by Expertise</span>
            </h1>
            <p className="hero-description">
              Personalised neurosurgical care with a focus on clarity,
              precision and patient wellbeing.
            </p>
            <div className="hero-actions">
              <Link className="button button-cyan" href="/contact-us">
                <CalendarIcon />
                Book a consultation
              </Link>
              <a className="button button-hero-outline" href="#care">
                <span className="play-icon" aria-hidden="true">▶</span>
                Explore treatments
              </a>
            </div>
            <p className="hero-qualifications">
              Dr. Pranjal Pandey <span>·</span> MBBS, MS, MCh Neurosurgery
            </p>
          </div>

          <div className="hero-visual">
            <div className="neural-art" aria-hidden="true" />
            <div className="hero-portrait">
              <video
                className="hero-doctor-video"
                aria-hidden="true"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster="/images/hero-surgical-care-poster.jpg"
              >
                <source
                  src="/videos/home-hero-surgical-care.mp4"
                  type="video/mp4"
                />
              </video>
              <span className="portrait-label">Neurosurgical Care · Brain &amp; Spine</span>
            </div>
            <span className="hero-art-label" aria-hidden="true">BRAIN · SPINE · NERVES</span>
          </div>
        </div>

        <div className="container expertise-ribbon" id="expertise">
          <div className="ribbon-item">
            <ExpertiseIcon kind="brain" />
            <span>Neurosurgical expertise</span>
          </div>
          <span className="ribbon-divider" />
          <div className="ribbon-item">
            <ExpertiseIcon kind="spine" />
            <span>Brain &amp; spine care</span>
          </div>
          <span className="ribbon-divider" />
          <div className="ribbon-item">
            <ExpertiseIcon kind="care" />
            <span>Patient-first approach</span>
          </div>
        </div>
      </section>

      <section className="credentials-section" aria-labelledby="credentials-title">
        <div className="container">
          <div className="credentials-heading">
            <p className="section-eyebrow"><span /> Training &amp; recognition <span /></p>
            <h2 id="credentials-title">Accreditations - Competencies</h2>
            <p>
              Qualifications and recognition listed in Dr. Pandey&apos;s
              professional profile.
            </p>
          </div>
          <div className="credentials-grid">
            {credentials.map((credential, index) => (
              <article className="credential-card" key={credential.label}>
                <span className="credential-index">0{index + 1}</span>
                <strong>{credential.label}</strong>
                <h3>{stripFullStopsFromHeading(credential.detail)}</h3>
                <p>{credential.note}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="care-section" id="care" aria-labelledby="care-title">
        <div className="container">
          <div className="section-heading">
            <p className="section-eyebrow"><span /> Treatments <span /></p>
            <h2 id="care-title">Specialised Care Across Brain &amp; Spine Conditions</h2>
          </div>
          <div className="care-grid">
            {careAreas.map((area) => (
              <Link
                className="care-card"
                href={`/${area.slug}`}
                key={area.title}
                aria-label={`Read about ${area.title}`}
              >
                <span className="care-icon">
                  <CareIcon kind={area.icon} />
                </span>
                <span className="care-card-copy">
                  <strong>{area.title}</strong>
                  <span>{area.description}</span>
                </span>
                <ArrowIcon />
              </Link>
            ))}
          </div>
          <Link className="all-treatments-link" href="/treatments">
            View all treatments <ArrowIcon />
          </Link>
        </div>
      </section>

      <DoctorProfileSection id="doctor" />

      <section className="featured-videos-section" id="videos" aria-labelledby="videos-title">
        <div className="container">
          <div className="media-section-heading">
            <div>
              <p className="section-eyebrow"><span /> Learn from the specialist <span /></p>
              <h2 id="videos-title">Expert guidance, in your pocket</h2>
              <p>Clear, practical videos about common brain and spine concerns.</p>
            </div>
            <a
              className="media-heading-link"
              href="https://www.youtube.com/channel/UCYAuhZfBTLq2btZfBpdZrTQ"
              target="_blank"
              rel="noreferrer"
            >
              Explore the YouTube channel <ArrowIcon />
            </a>
          </div>
          <div className="featured-videos-grid">
            {featuredVideos.map((video) => (
              <a
                className="video-card"
                href={`https://www.youtube.com/watch?v=${video.id}`}
                key={video.id}
                target="_blank"
                rel="noreferrer"
                aria-label={`Watch video: ${video.title}`}
              >
                <span className="video-card-image">
                  <Image
                    src={video.image}
                    alt=""
                    fill
                    sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1040px) 45vw, 30vw"
                  />
                  <span className="video-card-category">{video.category}</span>
                  <span className="video-card-play" aria-hidden="true">▶</span>
                </span>
                <span className="video-card-copy">
                  <strong>{video.title}</strong>
                  <span>Watch on YouTube <ArrowIcon /></span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section
        className="patient-testimonials-section"
        aria-labelledby="patient-testimonials-title"
      >
        <div className="container">
          <div className="editorial-section-heading">
            <div>
              <p className="section-eyebrow"><span /> Patient testimonials <span /></p>
              <h2 id="patient-testimonials-title">Experiences shared by patients</h2>
            </div>
            <Link className="editorial-card-link" href="/patient-stories">
              Read patient stories <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="patient-testimonial-grid">
            {patientTestimonials.map((testimonial, index) => (
              <figure className="patient-testimonial-card" key={testimonial.quote}>
                <span className="patient-testimonial-mark" aria-hidden="true">“</span>
                <blockquote>{testimonial.quote}</blockquote>
                <figcaption>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{testimonial.name} · {testimonial.location}</strong>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="patient-testimonial-note">
            These are individual experiences and are not a guarantee of
            treatment outcomes.
          </p>
        </div>
      </section>

      <section className="home-blog-section" aria-labelledby="home-blog-title">
        <div className="container">
          <div className="editorial-section-heading">
            <div>
              <p className="section-eyebrow"><span /> Brain &amp; spine insights <span /></p>
              <h2 id="home-blog-title">Latest articles from the clinic</h2>
            </div>
            <Link className="editorial-card-link" href="/blog">
              Browse all articles <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="editorial-card-grid home-blog-grid">
            {blogPosts.slice(0, 3).map((post) => (
              <EditorialCard
                key={post.slug}
                href={`/${post.slug}`}
                title={post.title}
                excerpt={post.excerpt}
                image={post.featuredImage}
                label={post.category}
                date={post.date}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="certificates-section" id="achievements" aria-labelledby="achievements-title">
        <div className="container certificates-layout">
          <div className="certificates-intro">
            <p className="section-eyebrow"><span /> Achievements &amp; certificates <span /></p>
            <h2 id="achievements-title">A record of learning and recognition</h2>
            <p>
              Explore a selection of professional certificates and recognition
              featured on Dr. Pandey&apos;s website.
            </p>
            <div className="certificates-intro-note">
              <strong>{String(achievementCertificates.length).padStart(2, "0")}</strong>
              <span>
                <b>Featured certificates</b>
                <small>Professional development &amp; recognition</small>
              </span>
            </div>
            <div className="certificates-highlight-list" aria-label="Credentials overview">
              <p className="certificates-highlight-heading">Beyond the certificates</p>
              <div className="certificates-highlight-items">
                {certificateHighlights.map((highlight, index) => (
                  <div className="certificates-highlight-item" key={highlight.title}>
                    <span className="certificates-highlight-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="certificates-highlight-copy">
                      <strong>{highlight.title}</strong>
                      <small>{highlight.detail}</small>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="certificates-carousel">
            <CertificateCarousel certificates={achievementCertificates} />
          </div>
        </div>
      </section>

      <section className="consultation-section" aria-labelledby="consultation-title">
        <div className="container">
          <div className="consultation-heading">
            <p className="section-eyebrow"><span /> Your visit <span /></p>
            <h2 id="consultation-title">A clear path to your consultation</h2>
            <p>Three simple ways to prepare for a conversation with the clinic.</p>
          </div>
          <div className="consultation-steps">
            {consultationSteps.map((step, index) => (
              <article className="consultation-step" key={step.title}>
                <span className="step-number">0{index + 1}</span>
                <h3>{stripFullStopsFromHeading(step.title)}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="faq-section" aria-labelledby="faq-title">
        <div className="container faq-layout">
          <div className="faq-intro">
            <p className="section-eyebrow"><span /> Helpful information <span /></p>
            <h2 id="faq-title">Questions before you book?</h2>
            <p>
              Practical information to help you prepare. For personal medical
              advice, please speak directly with a qualified clinician.
            </p>
            <a className="text-link" href={`tel:${contactDetails.phoneTel}`}>
              Call the clinic <ArrowIcon />
            </a>
          </div>
          <div className="faq-list">
            {homeFaqs.map((faq) => (
              <details className="faq-item" key={faq.question}>
                <summary>
                  {faq.question}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="clinic-section" aria-labelledby="clinic-title">
        <div className="container clinic-panel">
          <div className="clinic-copy">
            <p className="section-eyebrow"><span /> Find us <span /></p>
            <h2 id="clinic-title">Visit the clinic in Saket</h2>
            <p className="clinic-name">Neuro Mind TMS Center</p>
            <address>{contactDetails.address}</address>
            <div className="clinic-actions">
              <a
                className="button button-cyan"
                href="https://maps.google.com/?q=J-203+Block+J+Saket+New+Delhi+110017"
                target="_blank"
                rel="noreferrer"
              >
                Get directions <ArrowIcon />
              </a>
              <a className="clinic-phone" href={`tel:${contactDetails.phoneTel}`}>
                Call to confirm availability
              </a>
            </div>
          </div>
          <div className="clinic-map-art" aria-hidden="true">
            <span className="map-road map-road-one" />
            <span className="map-road map-road-two" />
            <span className="map-road map-road-three" />
            <span className="map-pin"><LocationIcon /></span>
            <span className="map-label">SAKET · NEW DELHI</span>
          </div>
        </div>
      </section>

      <section className="appointment-section" id="contact" aria-labelledby="appointment-title">
        <div className="container appointment-banner">
          <div className="appointment-title">
            <span className="appointment-icon"><CalendarIcon /></span>
            <h2 id="appointment-title">Schedule Your Consultation</h2>
          </div>
          <p>Get expert opinion and personalised care for your brain and spine concerns.</p>
          <Link className="button button-cyan" href="/contact-us">
            Book an appointment <ArrowIcon />
          </Link>
        </div>
      </section>
    </main>
  );
}
