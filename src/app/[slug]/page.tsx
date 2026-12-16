import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { EditorialContent } from "@/components/editorial-content";
import { editorialEntries } from "@/lib/editorial-content";
import { findPublishedEntryBySlug } from "@/lib/editorial-data";
import { contactDetails } from "@/lib/site-content";

const siteUrl = "https://www.drpranjal.com";

type EditorialPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return editorialEntries.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: EditorialPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = await findPublishedEntryBySlug(slug);
  if (!entry) {
    return {};
  }

  const canonical = `/${entry.slug}/`;
  return {
    title: entry.title,
    description: entry.excerpt.slice(0, 160),
    alternates: { canonical },
    openGraph: {
      title: entry.title,
      description: entry.excerpt.slice(0, 160),
      url: `${siteUrl}${canonical}`,
      images: entry.featuredImage ? [entry.featuredImage.src] : undefined,
    },
  };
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
      <Suspense fallback={<main className="container">Loading editorial content...</main>}>
        <EditorialDetailContent {...props} />
      </Suspense>
    </>
  );
}

async function EditorialDetailContent({ params }: EditorialPageProps) {
  const { slug } = await params;
  const entry = await findPublishedEntryBySlug(slug);
  if (!entry) {
    notFound();
  }

  const blogPost = entry.type === "post";
  const hasInlineFeaturedImage =
    entry.featuredImage &&
    containsImage(entry.content, entry.featuredImage.src);
  const articleStructuredData = blogPost
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: entry.title,
        description: entry.excerpt,
        datePublished: entry.date,
        author: { "@type": "Person", name: "Dr. Pranjal Pandey" },
        image: entry.featuredImage
          ? `${siteUrl}${entry.featuredImage.src}`
          : undefined,
        mainEntityOfPage: `${siteUrl}/${entry.slug}/`,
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
      <header className="editorial-detail-header">
        <div className="container">
          <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href={blogPost ? "/blog/" : "/treatments/"}>
              {blogPost ? "Blog" : "Treatments"}
            </Link>
            <span aria-hidden="true">/</span>
            <span>{entry.title}</span>
          </nav>
          <p className="section-eyebrow">
            <span /> {blogPost ? "Neurosurgery insights" : "Treatment guide"} <span />
          </p>
          <h1>{entry.title}</h1>
          <p className="editorial-detail-excerpt">{entry.excerpt}</p>
          <div className="editorial-byline">
            <span>Dr. Pranjal Pandey</span>
            {blogPost ? (
              <time dateTime={entry.date}>{formatDate(entry.date)}</time>
            ) : null}
          </div>
        </div>
      </header>

      <article className="editorial-article">
        {entry.featuredImage && !hasInlineFeaturedImage ? (
          <div className="editorial-cover">
            <Image
              src={entry.featuredImage.src}
              alt={entry.featuredImage.alt}
              fill
              priority
              sizes="(max-width: 760px) 100vw, 900px"
            />
          </div>
        ) : null}
        <EditorialContent nodes={entry.content} />
        <aside className="editorial-medical-note">
          <strong>Important</strong>
          <p>
            This information is for general education and does not replace
            professional medical advice, diagnosis or treatment. Discuss your
            symptoms and care options with a qualified clinician.
          </p>
          <a href={`tel:${contactDetails.phoneTel}`}>
            Call the clinic: {contactDetails.phoneDisplay}
          </a>
        </aside>
      </article>

      <section className="editorial-related-section">
        <div className="container editorial-related-panel">
          <div>
            <p className="section-eyebrow"><span /> Continue exploring <span /></p>
            <h2>{blogPost ? "More brain & spine insights" : "Explore other treatment guides"}</h2>
          </div>
          <Link className="button button-cyan" href={blogPost ? "/blog/" : "/treatments/"}>
            {blogPost ? "Browse all articles" : "View all treatments"}
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
