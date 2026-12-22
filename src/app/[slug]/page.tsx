import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { EditorialRelatedCarousel } from "@/components/editorial-related-carousel";
import { TreatmentDetailPage } from "@/components/treatment-detail-page";
import { EditorialTableOfContents } from "@/components/editorial-table-of-contents";
import {
  EditorialContent,
  getEditorialHeadings,
} from "@/components/editorial-content";
import { SiteLoading } from "@/components/site-loading";
import { AppointmentForm } from "@/app/appointments/appointment-form";
import { editorialEntries } from "@/lib/editorial-content";
import {
  findPublishedEntryBySlug,
  listPublicEditorialEntries,
  type EditorialSummary,
} from "@/lib/editorial-data";
import { partitionRelatedEntries } from "@/lib/editorial-workflows.mjs";
import { contactDetails } from "@/lib/site-content";
import {
  stripFullStopsFromHeading,
  toSentenceCaseHeading,
} from "@/lib/heading-text";
import { getEditorialMetadata } from "@/lib/editorial-seo";
import {
  getTreatmentHeroImage,
  getUniqueTreatmentCardImages,
} from "@/lib/treatment-hero-images";

const siteUrl = "https://www.drpranjal.com";

type EditorialPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return editorialEntries.map((entry) => ({ slug: entry.slug }));
}

function toIsoDateTime(value: string) {
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00Z`
    : /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value.replace(" ", "T")}Z`;
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.valueOf()) ? value : parsed.toISOString();
}

const relatedTopicGroups = [
  ["migraine", "headache"],
  ["tumor", "tumour", "brain tumor", "brain tumour"],
  ["spine", "back pain", "slip disc", "herniated disc", "sciatica", "pivd"],
  ["stroke", "brain hemorrhage", "brain haemorrhage", "paralysis"],
  ["epilepsy", "seizure"],
  ["neurocysticercosis", "cysticercosis", "neuro infection", "neuro infections"],
  ["hydrocephalus"],
  ["parkinson"],
  ["dementia"],
  ["cerebral palsy"],
];

const relatedStopWords = new Set([
  "about", "after", "and", "are", "best", "can", "care", "complete", "consult",
  "delhi", "doctor", "does", "during", "for", "from", "guide", "health", "how",
  "in", "is", "of", "on", "or", "patient", "pandey", "pranjal", "recovery", "specialist",
  "treatment", "treatments", "what", "when", "which", "with", "neurosurgeon",
  "neurosurgery", "surgeon", "surgery", "years", "experience", "awarded",
  "general", "mbbs", "mch", "regional", "resident", "tysa", "winner", "yrs",
  "zonal", "over",
  "you", "your", "suffering", "pain", "don", "doesn", "take", "medicines",
  "medicine", "symptoms", "condition", "severe", "frequent", "working",
]);

function getRelatedText(entry: Pick<EditorialSummary, "title" | "slug" | "excerpt">) {
  return `${entry.title} ${entry.slug.replace(/-/g, " ")} ${entry.excerpt}`
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getRelatedTopicGroupIndexes(
  entry: Pick<EditorialSummary, "title" | "slug" | "excerpt">,
) {
  const text = `${entry.title} ${entry.slug.replace(/-/g, " ")}`.toLowerCase();
  return relatedTopicGroups.flatMap((group, index) =>
    group.some((topic) => text.includes(topic)) ? [index] : [],
  );
}

function getRelatedTerms(entry: Pick<EditorialSummary, "title" | "slug" | "excerpt">) {
  const text = getRelatedText(entry);
  const terms = new Set(
    text
      .split(/[^a-z0-9]+/)
      .filter((term) => term.length > 2 && !relatedStopWords.has(term)),
  );
  return terms;
}

function getRelatedEntries(
  current: EditorialSummary,
  entries: EditorialSummary[],
  limit: number,
  fillLimit = false,
) {
  const currentTerms = getRelatedTerms(current);
  const currentTopicGroups = getRelatedTopicGroupIndexes(current);
  const ranked = entries
    .filter((candidate) => candidate.slug !== current.slug)
    .map((candidate) => {
      const candidateTerms = getRelatedTerms(candidate);
      const candidateTopicGroups = getRelatedTopicGroupIndexes(candidate);
      const sharedTopicGroups = currentTopicGroups.filter((groupIndex) =>
        candidateTopicGroups.includes(groupIndex),
      );
      let score = sharedTopicGroups.length * 100;
      for (const term of currentTerms) {
        if (candidateTerms.has(term)) {
          score += term.length > 5 ? 3 : 1;
        }
      }
      return { entry: candidate, score, hasSharedTopic: sharedTopicGroups.length > 0 };
    })
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.entry.title.localeCompare(right.entry.title),
    );
  const relevant = ranked.filter((item) =>
    currentTopicGroups.length > 0
      ? item.hasSharedTopic
      : item.score >= 6,
  );
  const relevantSlugs = new Set(relevant.map((item) => item.entry.slug));
  const selected = fillLimit
    ? [
        ...relevant,
        ...ranked.filter((item) => !relevantSlugs.has(item.entry.slug)),
      ]
    : relevant;
  return selected.slice(0, limit).map((item) => item.entry);
}

export async function generateMetadata({
  params,
}: EditorialPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = await findPublishedEntryBySlug(slug);
  if (!entry) {
    return {};
  }
  return getEditorialMetadata(
    entry.type === "treatment"
      ? {
          ...entry,
          ogImage: getTreatmentHeroImage(
            entry.slug,
            entry.ogImage ?? entry.featuredImage,
          ),
        }
      : entry,
  );
}

function containsImage(nodes: Parameters<typeof EditorialContent>[0]["nodes"], src: string): boolean {
  return nodes.some(
    (node) =>
      node.type === "element" &&
      ((node.tag === "img" && node.attributes.src === src) ||
        containsImage(node.children, src)),
  );
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

async function RequestTimeMarker() {
  await connection();
  return null;
}

export default function EditorialDetailPage(props: EditorialPageProps) {
  return (
    <>
      <Suspense fallback={null}>
        <RequestTimeMarker />
      </Suspense>
      <Suspense
        fallback={
          <SiteLoading
            title="Your care information"
            message="Preparing this article for you."
          />
        }
      >
        <EditorialDetailContent {...props} />
      </Suspense>
    </>
  );
}

async function EditorialDetailContent({ params }: EditorialPageProps) {
  const { slug } = await params;
  const [entry, publicEntries] = await Promise.all([
    findPublishedEntryBySlug(slug),
    listPublicEditorialEntries(),
  ]);
  if (!entry) {
    notFound();
  }

  if (entry.type === "treatment") {
    const treatmentEntries = publicEntries.filter(
      (candidate) => candidate.type === "treatment",
    );
    return (
      <TreatmentDetailPage
        entry={entry}
        relatedEntries={getRelatedEntries(entry, treatmentEntries, 4, true)}
        allTreatmentEntries={treatmentEntries}
      />
    );
  }

  const blogPost = entry.type === "post";
  const relatedSources = blogPost
    ? publicEntries.filter((candidate) => candidate.type === "post")
    : publicEntries;
  const relatedEntries = getRelatedEntries(entry, relatedSources, 8, blogPost);
  const { sidebarEntries, carouselEntries } =
    partitionRelatedEntries(relatedEntries);
  const treatmentCardImages = Object.fromEntries(
    getUniqueTreatmentCardImages(
      publicEntries.filter((candidate) => candidate.type === "treatment"),
    ),
  );
  const hasInlineFeaturedImage =
    entry.featuredImage &&
    containsImage(entry.content, entry.featuredImage.src);
  const editorialHeadings = getEditorialHeadings(entry.content, blogPost);
  const articleStructuredData = blogPost
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "@id": `${siteUrl}/${entry.slug}#article`,
        headline: entry.title,
        description: entry.excerpt,
        datePublished: toIsoDateTime(entry.publishedAtUtc ?? entry.date),
        dateModified: toIsoDateTime(entry.updatedAt ?? entry.date),
        author: {
          "@type": "Person",
          name: "Dr. Pranjal Pandey",
          url: siteUrl,
        },
        image: entry.featuredImage
          ? `${siteUrl}${entry.featuredImage.src}`
          : undefined,
        mainEntityOfPage: `${siteUrl}/${entry.slug}`,
      }
    : null;
  return (
    <main className="editorial-detail-page">
      {articleStructuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(articleStructuredData).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          {
            name: blogPost ? "Blog" : "Treatments",
            url: `${siteUrl}/${blogPost ? "blog" : "treatments"}`,
          },
          { name: entry.title, url: `${siteUrl}/${entry.slug}` },
        ]}
      />
      <header
        className={`editorial-detail-header${blogPost ? " editorial-detail-header-blog" : ""}`}
      >
        {blogPost ? (
          <>
            <Image
              className="editorial-detail-header-image"
              src="/images/hero-surgical-care-poster.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
            />
            <div className="editorial-detail-header-shade" aria-hidden="true" />
          </>
        ) : null}
        <div className="container">
          <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href={blogPost ? "/blog" : "/treatments"}>
              {blogPost ? "Blog" : "Treatments"}
            </Link>
            <span aria-hidden="true">/</span>
            <span>{toSentenceCaseHeading(entry.title)}</span>
          </nav>
          <p className="section-eyebrow">
            <span /> {blogPost ? "Neurosurgery insights" : "Treatment guide"} <span />
          </p>
          <h1>{toSentenceCaseHeading(stripFullStopsFromHeading(entry.title))}</h1>
          <p className="editorial-detail-excerpt">{entry.excerpt}</p>
          <div className="editorial-byline">
            <span>Dr. Pranjal Pandey</span>
            {blogPost ? (
              <time dateTime={entry.date}>{formatDate(entry.date)}</time>
            ) : null}
          </div>
        </div>
      </header>

      <section className="editorial-reading-section" aria-label="Article and care information">
        <div className="container editorial-reading-layout">
          <aside className="editorial-reading-sidebar editorial-reading-sidebar-left">
            <EditorialTableOfContents headings={editorialHeadings.headings} />
            <div className="editorial-guide-details">
              <p className="editorial-sidebar-eyebrow">Guide details</p>
              <strong>{blogPost ? "Health article" : "Treatment guide"}</strong>
              <span>By Dr. Pranjal Pandey</span>
              {blogPost ? (
                <time dateTime={entry.date}>{formatDate(entry.date)}</time>
              ) : (
                <span>For discussion with a qualified clinician</span>
              )}
            </div>
          </aside>

          <article className="editorial-article" id="article-overview">
            {entry.featuredImage && !hasInlineFeaturedImage ? (
              <div
                className={`editorial-cover${entry.featuredImage.height > entry.featuredImage.width ? " editorial-cover-portrait" : ""}`}
              >
                <Image
                  src={entry.featuredImage.src}
                  alt={entry.featuredImage.alt}
                  fill
                  priority
                  sizes="(max-width: 760px) 100vw, (max-width: 1100px) 70vw, 48vw"
                />
              </div>
            ) : null}
            <EditorialContent
              nodes={entry.content}
              headingIds={editorialHeadings.ids}
              normalizeHeadingCase={blogPost}
            />
            <aside className="editorial-medical-note" id="important-medical-note">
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

          <aside className="editorial-reading-sidebar editorial-reading-sidebar-right editorial-reading-sidebar-booking">
            <section className="editorial-appointment-card" aria-labelledby="editorial-appointment-title">
              <header className="editorial-appointment-card-header">
                <span className="editorial-appointment-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="3.5" y="5.5" width="17" height="15" rx="2.5" />
                    <path d="M7.5 3.5v4M16.5 3.5v4M3.5 10h17M8 14h3M8 17h7" />
                  </svg>
                </span>
                <div>
                  <p className="editorial-sidebar-eyebrow">Take the next step</p>
                  <h2 id="editorial-appointment-title">Request an appointment</h2>
                </div>
                <p>
                  Share a preferred time and the clinic will call to discuss
                  availability before confirming your visit.
                </p>
              </header>
              <AppointmentForm variant="sidebar" />
            </section>
            <div className="editorial-consultation-card">
              <p className="editorial-sidebar-eyebrow">Personal guidance</p>
              <h2>Questions about your next step?</h2>
              <p className="editorial-consultation-copy">
                Speak with the clinic about arranging a consultation and
                discussing your concerns.
              </p>
              <div className="editorial-consultant">
                <div className="editorial-consultant-photo">
                  <Image
                    src="/images/dr-pranjal-pandey.png"
                    alt=""
                    fill
                    sizes="64px"
                  />
                </div>
                <div>
                  <strong>Dr. Pranjal Pandey</strong>
                  <span>Neurosurgeon · New Delhi</span>
                </div>
              </div>
              <Link className="button button-cyan editorial-sidebar-button" href="/appointments">
                Request an appointment <span aria-hidden="true">↗</span>
              </Link>
              <a className="editorial-sidebar-phone" href={`tel:${contactDetails.phoneTel}`}>
                <span>Or call the clinic</span>
                <strong>{contactDetails.phoneDisplay}</strong>
              </a>
              <div className="editorial-clinic-location">
                <span className="editorial-location-mark" aria-hidden="true">⌖</span>
                <span>{contactDetails.address}</span>
              </div>
            </div>
            {sidebarEntries.length > 0 ? (
              <section className="editorial-related-sidebar" aria-labelledby="related-sidebar-title">
                <p className="editorial-sidebar-eyebrow">Keep exploring</p>
                <h2 id="related-sidebar-title">
                  {blogPost ? "Related articles" : "Related guides"}
                </h2>
                <div className="editorial-related-sidebar-list">
                  {sidebarEntries.map((related, index) => (
                    <Link
                      className="editorial-related-sidebar-item"
                      href={`/${related.slug}`}
                      key={related.slug}
                    >
                      <span className="editorial-related-sidebar-main">
                        <span className="editorial-related-sidebar-thumbnail">
                          {related.featuredImage ? (
                            <Image
                              src={related.featuredImage.src}
                              alt={related.featuredImage.alt}
                              width={related.featuredImage.width}
                              height={related.featuredImage.height}
                              sizes="76px"
                            />
                          ) : (
                            <span className="editorial-related-sidebar-placeholder" aria-hidden="true">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                          )}
                        </span>
                        <span className="editorial-related-sidebar-copy">
                          <span>
                            {related.type === "post" ? "Article" : "Treatment guide"} ·{" "}
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <strong>{related.title}</strong>
                        </span>
                        <span className="editorial-related-sidebar-arrow" aria-hidden="true">
                          ↗
                        </span>
                      </span>
                      <span className="editorial-related-sidebar-description">
                        {related.excerpt}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      </section>

      {carouselEntries.length > 0 ? (
        <section className="editorial-related-section" aria-labelledby="related-content-title">
          <div className="container">
            <div className="editorial-related-heading">
              <div>
                <p className="section-eyebrow"><span /> Continue exploring <span /></p>
                <h2 id="related-content-title">
                  {blogPost ? "Related articles" : "Specialist care guides"}
                </h2>
              </div>
              <Link href={blogPost ? "/blog" : "/treatments"}>
                Browse all {blogPost ? "articles" : "treatments"}
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <EditorialRelatedCarousel
              entries={carouselEntries}
              treatmentCardImages={treatmentCardImages}
            />
          </div>
        </section>
      ) : null}

      <section className="editorial-next-step-section">
        <div className="container">
          <div className="editorial-next-step-card">
            <div className="editorial-next-step-copy">
              <p className="editorial-next-step-eyebrow">A thoughtful next step</p>
              <h2>Clear guidance starts with a conversation</h2>
              <p>
                Online information can help you prepare questions. For advice
                about your own health, speak directly with a qualified clinician.
              </p>
              <div className="editorial-next-step-actions">
                <Link className="editorial-next-step-primary" href="/appointments">
                  Request an appointment <span aria-hidden="true">↗</span>
                </Link>
                <a className="editorial-next-step-phone" href={`tel:${contactDetails.phoneTel}`}>
                  Call {contactDetails.phoneDisplay}
                </a>
              </div>
            </div>
            <div className="editorial-next-step-mark">
              <Image
                src="/images/dr-pranjal-pandey-logo.png"
                alt=""
                width={495}
                height={631}
              />
              <span>Saket · New Delhi</span>
            </div>
          </div>
          <div className="editorial-next-step-footer">
            <span>{blogPost ? "Continue exploring brain & spine insights" : "Explore more specialist care guides"}</span>
            <Link href={blogPost ? "/blog" : "/treatments"}>
              {blogPost ? "Browse all articles" : "View all treatments"}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
