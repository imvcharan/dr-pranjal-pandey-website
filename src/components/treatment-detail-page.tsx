import Image from "next/image";
import Link from "next/link";
import { AppointmentForm } from "@/app/appointments/appointment-form";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { DoctorProfileSection } from "@/components/doctor-profile-section";
import { EditorialCard } from "@/components/editorial-card";
import { YouTubeVideoPreview } from "@/components/youtube-video-preview";
import {
  EditorialContent,
  getEditorialHeadings,
} from "@/components/editorial-content";
import type { EditorialSummary } from "@/lib/editorial-data";
import type {
  EditorialContentNode,
  TreatmentEntry,
} from "@/lib/editorial-content";
import {
  contactDetails,
} from "@/lib/site-content";
import { stripFullStopsFromHeading } from "@/lib/heading-text";
import { getTreatmentHeroImage } from "@/lib/treatment-hero-images";
import { getTreatmentVideoIds } from "@/lib/treatment-videos";

const siteUrl = "https://www.drpranjal.com";

function getNodeText(node: EditorialContentNode): string {
  return node.type === "text"
    ? node.text
    : node.children.map(getNodeText).join("");
}

function getTreatmentArticleContent(nodes: EditorialContentNode[]) {
  const repeatedSections = new Set([
    "related treatments",
    "contact dr pranjal pandey today",
  ]);
  let omitSection = false;

  return nodes.filter((node) => {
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

function isTreatmentImageNode(node: EditorialContentNode): boolean {
  if (node.type !== "element") {
    return false;
  }
  return (
    node.tag === "img" ||
    (node.tag === "figure" && containsInlineImage(node.children)) ||
    (node.tag === "a" &&
      !getNodeText(node).trim() &&
      containsInlineImage(node.children))
  );
}

function isTreatmentTextBlock(node: EditorialContentNode): boolean {
  return (
    node.type === "element" &&
    ["blockquote", "ol", "p", "table", "ul"].includes(node.tag) &&
    Boolean(getNodeText(node).trim())
  );
}

function distributeSectionImages(
  nodes: EditorialContentNode[],
): EditorialContentNode[] {
  const images: EditorialContentNode[] = [];
  const imagePositions: number[] = [];
  const seenImagePositions = new Set<number>();
  let textBlockCount = 0;
  let hasRepeatedImagePosition = false;

  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (isTreatmentImageNode(node)) {
      while (
        index < nodes.length &&
        isTreatmentImageNode(nodes[index])
      ) {
        images.push(nodes[index]);
        imagePositions.push(textBlockCount);
        hasRepeatedImagePosition =
          hasRepeatedImagePosition || seenImagePositions.has(textBlockCount);
        seenImagePositions.add(textBlockCount);
        index += 1;
      }
      index -= 1;
    } else if (isTreatmentTextBlock(node)) {
      textBlockCount += 1;
    }
  }

  if (
    images.length === 0 ||
    textBlockCount === 0 ||
    textBlockCount < images.length ||
    (!hasRepeatedImagePosition && imagePositions[0] !== 0)
  ) {
    return nodes;
  }

  const targetPositions = [...imagePositions];
  for (let index = 0; index < imagePositions.length; ) {
    const position = imagePositions[index];
    let stackEnd = index + 1;
    while (
      stackEnd < imagePositions.length &&
      imagePositions[stackEnd] === position
    ) {
      stackEnd += 1;
    }

    const stackLength = stackEnd - index;
    if (stackLength > 1) {
      const start = Math.max(
        1,
        Math.min(position - stackLength + 1, textBlockCount - stackLength + 1),
      );
      for (let stackIndex = 0; stackIndex < stackLength; stackIndex += 1) {
        targetPositions[index + stackIndex] = start + stackIndex;
      }
    } else if (position === 0) {
      targetPositions[index] = 1;
    }
    index = stackEnd;
  }

  for (let index = 1; index < targetPositions.length; index += 1) {
    targetPositions[index] = Math.max(
      targetPositions[index],
      targetPositions[index - 1] + 1,
    );
  }

  if (targetPositions[targetPositions.length - 1] > textBlockCount) {
    for (let index = targetPositions.length - 1; index >= 0; index -= 1) {
      targetPositions[index] =
        index === targetPositions.length - 1
          ? textBlockCount
          : Math.min(targetPositions[index], targetPositions[index + 1] - 1);
    }
  }

  const contentNodes = nodes.filter((node) => !isTreatmentImageNode(node));
  const arranged: EditorialContentNode[] = [];
  let textBlockIndex = 0;
  let imageIndex = 0;

  for (const node of contentNodes) {
    arranged.push(node);
    if (isTreatmentTextBlock(node)) {
      textBlockIndex += 1;
      if (targetPositions[imageIndex] === textBlockIndex) {
        arranged.push(images[imageIndex]);
        imageIndex += 1;
      }
    }
  }

  return arranged;
}

function arrangeTreatmentImages(nodes: EditorialContentNode[]) {
  const sections: EditorialContentNode[][] = [];
  let section: EditorialContentNode[] = [];

  for (const node of nodes) {
    if (
      node.type === "element" &&
      node.tag === "h2" &&
      section.length > 0
    ) {
      sections.push(distributeSectionImages(section));
      section = [];
    }
    section.push(node);
  }

  if (section.length > 0) {
    sections.push(distributeSectionImages(section));
  }

  return sections.flat();
}

function containsInlineImage(nodes: EditorialContentNode[]): boolean {
  return nodes.some(
    (node) =>
      node.type === "element" &&
      (node.tag === "img" || containsInlineImage(node.children)),
  );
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
  const articleContent = arrangeTreatmentImages(
    getTreatmentArticleContent(entry.content),
  );
  const featuredContentImage = containsInlineImage(articleContent)
    ? null
    : entry.featuredImage;
  const videoIds = getTreatmentVideoIds(entry.slug);
  const editorialHeadings = getEditorialHeadings(articleContent);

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
            <EditorialContent
              nodes={articleContent}
              headingIds={editorialHeadings.ids}
            />
            {featuredContentImage ? (
              <figure className="editorial-figure">
                <Image
                  src={featuredContentImage.src}
                  alt={featuredContentImage.alt}
                  width={featuredContentImage.width}
                  height={featuredContentImage.height}
                  sizes="(max-width: 760px) calc(100vw - 32px), min(900px, 100vw - 64px)"
                  className="editorial-inline-image"
                />
              </figure>
            ) : null}
            <aside className="editorial-medical-note">
              <strong>Important medical note</strong>
              <p>
                This information is for general education and does not replace
                professional medical advice, diagnosis or treatment. Discuss
                your symptoms and care options with a qualified clinician.
              </p>
              <a href={`tel:${contactDetails.phoneTel}`}>
                Call the clinic: {contactDetails.phoneDisplay}
              </a>
            </aside>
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
                  image={getTreatmentHeroImage(related.slug, related.featuredImage)}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="treatment-faq-section" aria-labelledby="treatment-faq-title">
        <div className="container">
          <div className="treatment-faq-heading">
            <div>
              <p className="section-eyebrow"><span /> Common questions <span /></p>
              <h2 id="treatment-faq-title">Frequently asked questions</h2>
            </div>
          </div>
          <div className="treatment-faq-list">
            <details>
              <summary>
                Does {title} always require surgery?
                <span aria-hidden="true">+</span>
              </summary>
              <p>
                Not necessarily. Management depends on the individual
                diagnosis and clinical assessment. Discuss appropriate options
                with a qualified clinician.
              </p>
            </details>
            <details>
              <summary>
                What should I bring to a consultation?
                <span aria-hidden="true">+</span>
              </summary>
              <p>
                Bring relevant reports, scan images and prescriptions if they
                are available. Please do not submit medical records through
                the appointment request form.
              </p>
            </details>
            <details>
              <summary>
                How do I request an appointment?
                <span aria-hidden="true">+</span>
              </summary>
              <p>
                Submit the appointment request form or call{" "}
                <a href={`tel:${contactDetails.phoneTel}`}>
                  {contactDetails.phoneDisplay}
                </a>
                . The clinic will contact you to discuss availability; a
                request does not confirm a booking.
              </p>
            </details>
          </div>
        </div>
      </section>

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
