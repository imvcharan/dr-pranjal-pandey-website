import Image from "next/image";
import Link from "next/link";
import { AppointmentForm } from "@/app/appointments/appointment-form";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { DoctorProfileSection } from "@/components/doctor-profile-section";
import { EditorialCard } from "@/components/editorial-card";
import { TreatmentSectionReader } from "@/components/treatment-section-reader";
import { YouTubeVideoPreview } from "@/components/youtube-video-preview";
import {
  EditorialContent,
  getEditorialHeadings,
} from "@/components/editorial-content";
import type { EditorialSummary } from "@/lib/editorial-data";
import type {
  EditorialContentNode,
  TreatmentSection,
  TreatmentEntry,
} from "@/lib/editorial-content";
import { treatmentSectionKeys } from "@/lib/editorial-content";
import {
  contactDetails,
} from "@/lib/site-content";
import { stripFullStopsFromHeading } from "@/lib/heading-text";
import { getTreatmentHeroImage } from "@/lib/treatment-hero-images";
import { getTreatmentVideoIds } from "@/lib/treatment-videos";
import {
  buildTreatmentSectionsFromLegacy,
  getTreatmentSectionTitle,
  hasTreatmentSectionContent,
} from "@/lib/treatment-sections";

const siteUrl = "https://www.drpranjal.com";

function getNodeText(node: EditorialContentNode): string {
  return node.type === "text"
    ? node.text
    : node.children.map(getNodeText).join("");
}

function isTreatmentHeroCredentials(node: EditorialContentNode): boolean {
  const text = getNodeText(node).replace(/\s+/g, " ").trim().toLowerCase();
  return (
    text.includes("mbbs") &&
    /m\.?\s*ch/.test(text) &&
    /years? of experience/.test(text)
  );
}

function isTreatmentHeroAction(node: EditorialContentNode): boolean {
  if (node.type !== "element" || node.tag !== "a") {
    return false;
  }

  const text = getNodeText(node)
    .replace(/[^a-z]+/gi, " ")
    .trim()
    .toLowerCase();
  const href = node.attributes.href?.toLowerCase() ?? "";
  return (
    text === "call us" ||
    text === "call now" ||
    text === "book appointment" ||
    href.endsWith("#contact")
  );
}

function removeRepeatedTreatmentHeroContent(
  nodes: EditorialContentNode[],
): EditorialContentNode[] {
  const credentialsIndex = nodes.findIndex(
    (node, index) => index < 6 && isTreatmentHeroCredentials(node),
  );
  if (credentialsIndex === -1) {
    return nodes;
  }

  let contentStartIndex = credentialsIndex + 1;
  while (
    contentStartIndex < nodes.length &&
    isTreatmentHeroAction(nodes[contentStartIndex])
  ) {
    contentStartIndex += 1;
  }

  return nodes.slice(contentStartIndex);
}

function getTreatmentArticleContent(nodes: EditorialContentNode[]) {
  const repeatedSections = new Set([
    "related treatments",
    "contact dr pranjal pandey today",
  ]);
  let omitSection = false;

  return removeRepeatedTreatmentHeroContent(nodes).filter((node) => {
    if (
      node.type === "element" &&
      (node.tag === "h2" || node.tag === "h3" || node.tag === "h4" || node.tag === "h5")
    ) {
      const heading = getNodeText(node)
        .replace(/\./g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
      omitSection = repeatedSections.has(heading);
      return !omitSection;
    }
    return !omitSection;
  });
}

export function TreatmentDetailPage({
  entry,
  relatedEntries,
}: {
  entry: TreatmentEntry;
  relatedEntries: EditorialSummary[];
}) {
  const title = stripFullStopsFromHeading(entry.title);
  const heroImage = getTreatmentHeroImage(entry.slug, entry.featuredImage);
  const treatmentSections =
    entry.treatmentSections && entry.treatmentSections.length > 0
      ? entry.treatmentSections
      : buildTreatmentSectionsFromLegacy(
          entry.title,
          entry.content,
          entry.featuredImage,
          entry.slug,
        );
  const visibleTreatmentSections = treatmentSections.filter((section) =>
    hasTreatmentSectionContent(section.content),
  );
  const articleContent = getTreatmentArticleContent(entry.content);
  const videoIds = getTreatmentVideoIds(entry.slug);
  const editorialHeadings = getEditorialHeadings(articleContent);
  const renderTreatmentSection = (section: TreatmentSection) => {
    const sectionTitle = getTreatmentSectionTitle(section.key, entry.title);
    const sectionContentIds = getEditorialHeadings(section.content, true);
    return (
      <section
        className={`treatment-section-card treatment-section-card-${section.key}`}
        id={`treatment-section-${section.key}`}
        key={section.key}
      >
        <header className="treatment-section-card-heading">
          <span>
            {String(treatmentSectionKeys.indexOf(section.key) + 1).padStart(2, "0")}
          </span>
          <h2>{sectionTitle}</h2>
        </header>
        <EditorialContent
          nodes={section.content}
          headingIds={sectionContentIds.ids}
          normalizeHeadingCase
        />
      </section>
    );
  };
  const sectionCards = visibleTreatmentSections.map(renderTreatmentSection);
  const readerSections = visibleTreatmentSections.map((section) => ({
    key: section.key,
    number: String(treatmentSectionKeys.indexOf(section.key) + 1).padStart(2, "0"),
    title: getTreatmentSectionTitle(section.key, entry.title),
  }));

  return (
    <main className="treatment-detail-page">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "Treatments", url: `${siteUrl}/treatments/` },
          { name: title, url: `${siteUrl}/${entry.slug}/` },
        ]}
      />

      <header className="treatment-detail-hero">
        {heroImage ? (
          <Image
            className="treatment-detail-hero-image"
            src={heroImage.src}
            alt=""
            fill
            priority
            sizes="100vw"
          />
        ) : null}
        <div className="treatment-detail-hero-shade" aria-hidden="true" />
        <div className="container treatment-detail-hero-content">
          <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/treatments">Treatments</Link>
            <span aria-hidden="true">/</span>
            <span>{title}</span>
          </nav>
          <p className="treatment-detail-eyebrow">Treatment information</p>
          <h1>{title}</h1>
          <p className="treatment-detail-excerpt">{entry.excerpt}</p>
          <div className="treatment-detail-actions">
            <Link href="/appointments" className="treatment-detail-primary">
              Request an appointment <span aria-hidden="true">→</span>
            </Link>
            <a href={`tel:${contactDetails.phoneTel}`} className="treatment-detail-phone">
              Call {contactDetails.phoneDisplay}
            </a>
          </div>
          <p className="treatment-detail-qualifications">
            <span aria-hidden="true">✦</span>
            MBBS · MS (General Surgery) · MCh Neurosurgery
            <span aria-hidden="true">|</span>
            10+ years&apos; experience
          </p>
        </div>
      </header>

      <section className="treatment-detail-main" aria-label="Treatment information and appointment request">
        <div className="container treatment-detail-layout">
          <article className="treatment-detail-article">
            {visibleTreatmentSections.length > 0 ? (
              <TreatmentSectionReader sections={readerSections}>
                {sectionCards}
              </TreatmentSectionReader>
            ) : (
              <EditorialContent
                nodes={articleContent}
                headingIds={editorialHeadings.ids}
              />
            )}
          </article>

          <aside className="treatment-detail-sidebar">
            <section className="treatment-appointment-panel" aria-labelledby="treatment-appointment-title">
              <header className="treatment-appointment-heading">
                <span aria-hidden="true">▦</span>
                <div>
                  <p>Take the next step</p>
                  <h2 id="treatment-appointment-title">Request an appointment</h2>
                </div>
              </header>
              <p className="treatment-appointment-copy">
                Share your details and the clinic team will contact you to
                discuss an appointment.
              </p>
              <AppointmentForm variant="sidebar" />
            </section>

            {videoIds.length > 0 ? (
              <section className="treatment-video-panel" aria-labelledby="treatment-video-title">
                <header className="treatment-video-panel-heading">
                  <p className="treatment-video-eyebrow">
                    <span aria-hidden="true">▶</span>
                    Watch and learn
                  </p>
                  <h2 id="treatment-video-title">Treatment videos</h2>
                  <p>Choose a video to watch.</p>
                </header>
                <div className="treatment-video-list">
                  {videoIds.map((videoId, index) => (
                    <article className="treatment-video-card" key={videoId}>
                      <YouTubeVideoPreview
                        videoId={videoId}
                        title={`${title} video ${index + 1}`}
                      />
                      <div className="treatment-video-card-copy">
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <h3>{`${title} video ${index + 1}`}</h3>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="treatment-location-panel" aria-labelledby="treatment-location-title">
              <p className="treatment-location-eyebrow">Clinic location</p>
              <h2 id="treatment-location-title">Saket, New Delhi</h2>
              <p>{contactDetails.address}</p>
              <Link href="/contact-us">Contact the clinic <span aria-hidden="true">→</span></Link>
            </section>
          </aside>
        </div>
      </section>

      <DoctorProfileSection />

      {relatedEntries.length > 0 ? (
        <section className="treatment-related-section" aria-labelledby="treatment-related-title">
          <div className="container">
            <div className="treatment-related-heading">
              <div>
                <p className="section-eyebrow"><span /> Continue exploring <span /></p>
                <h2 id="treatment-related-title">Related treatments</h2>
              </div>
              <Link href="/treatments">
                View all treatments <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="treatment-related-grid">
              {relatedEntries.map((related) => (
                <EditorialCard
                  key={related.slug}
                  href={`/${related.slug}`}
                  title={related.title}
                  excerpt={related.excerpt}
                  treatmentSlug={related.slug}
                  image={getTreatmentHeroImage(related.slug, related.featuredImage)}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="treatment-contact-section">
        <div className="container treatment-contact-card">
          <div>
            <p>Questions about {title}?</p>
            <h2>Clear guidance starts with a conversation</h2>
          </div>
          <div className="treatment-contact-actions">
            <Link href="/appointments">Request an appointment <span aria-hidden="true">→</span></Link>
            <a href={`tel:${contactDetails.phoneTel}`}>Call {contactDetails.phoneDisplay}</a>
          </div>
        </div>
      </section>
    </main>
  );
}
