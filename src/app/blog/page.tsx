import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { EditorialCard } from "@/components/editorial-card";
import { SiteLoading } from "@/components/site-loading";
import { listPublicEditorialEntries } from "@/lib/editorial-data";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";
import { stripFullStopsFromHeading } from "@/lib/heading-text";

const siteUrl = "https://www.drpranjal.com";
const sourcePage = getSitePageBySlug("blog");

export const metadata: Metadata = sourcePage
  ? getEditorialMetadata(sourcePage)
  : {
      title: "Brain & Spine Health Articles in Delhi",
      description:
        "Read neurosurgery, brain health and spine care articles from Dr. Pranjal Pandey.",
      alternates: { canonical: "/blog/" },
      openGraph: {
        title: "Brain & Spine Health Blog",
        description:
          "Practical information about brain, spine and neurological health from Dr. Pranjal Pandey.",
        url: `${siteUrl}/blog/`,
        siteName: "Dr. Pranjal Pandey",
        locale: "en_IN",
        type: "website",
        images: [
          {
            url: `${siteUrl}/images/site-content/best-migraine-doctor-in-delhi-ncr-dr--pranjal-pandey-8978121c33.jpeg`,
            alt: "Neurological consultation for migraine care",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: "Brain & Spine Health Blog",
        description:
          "Practical information about brain, spine and neurological health from Dr. Pranjal Pandey.",
        images: [
          `${siteUrl}/images/site-content/best-migraine-doctor-in-delhi-ncr-dr--pranjal-pandey-8978121c33.jpeg`,
        ],
      },
    };

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

export default function BlogIndexPage() {
  return (
    <Suspense
      fallback={
        <SiteLoading
          title="Brain & spine insights"
          message="Getting the latest articles ready for you."
        />
      }
    >
      <BlogIndexContent />
    </Suspense>
  );
}

async function BlogIndexContent() {
  const blogPosts = (await listPublicEditorialEntries()).filter(
    (entry) => entry.type === "post",
  );
  const featuredPost = blogPosts[0];

  return (
    <main className="editorial-listing-page">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "Blog", url: `${siteUrl}/blog/` },
        ]}
      />
      <section className="editorial-page-hero">
        <div className="container">
          <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Blog</span>
          </nav>
          <p className="section-eyebrow"><span /> Insights &amp; guidance <span /></p>
          <h1>Brain &amp; Spine Health, Explained</h1>
          <p>
            Explore articles about neurological conditions, treatment choices
            and questions to discuss with your doctor.
          </p>
        </div>
      </section>

      {featuredPost ? <section className="editorial-featured-section">
        <div className="container">
          <div className="editorial-section-heading">
            <div>
              <p className="section-eyebrow"><span /> Latest article <span /></p>
              <h2>New from the clinic</h2>
            </div>
            <span className="editorial-count">{blogPosts.length} articles</span>
          </div>

          <article className="editorial-featured-card">
            <Link
              className="editorial-featured-media"
              href={`/${featuredPost.slug}`}
              aria-label={`Read ${featuredPost.title}`}
            >
              {featuredPost.featuredImage ? (
                <Image
                  src={featuredPost.featuredImage.src}
                  alt={featuredPost.featuredImage.alt}
                  fill
                  sizes="(max-width: 760px) 100vw, 58vw"
                  priority
                />
              ) : (
                <span className="editorial-card-placeholder" aria-hidden="true">
                  Brain &amp; spine care
                </span>
              )}
            </Link>
            <div className="editorial-featured-copy">
              <span className="editorial-card-meta">
                <span>{"category" in featuredPost ? featuredPost.category : "Article"}</span>
                <time dateTime={featuredPost.date}>{formatDate(featuredPost.date)}</time>
              </span>
              <h2><Link href={`/${featuredPost.slug}`}>{stripFullStopsFromHeading(featuredPost.title)}</Link></h2>
              <p>{featuredPost.excerpt}</p>
              <Link className="editorial-card-link" href={`/${featuredPost.slug}`}>
                Read the article <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </article>
        </div>
      </section> : null}

      <section className="editorial-list-section" aria-labelledby="all-articles-title">
        <div className="container">
          <div className="editorial-section-heading">
            <div>
              <p className="section-eyebrow"><span /> From the archive <span /></p>
              <h2 id="all-articles-title">All articles</h2>
            </div>
          </div>
          <div className="editorial-card-grid">
            {(featuredPost ? blogPosts.slice(1) : blogPosts).map((post) => (
              <EditorialCard
                key={post.slug}
                href={`/${post.slug}`}
                title={post.title}
                excerpt={post.excerpt}
                image={post.featuredImage}
                label={"category" in post ? post.category : "Article"}
                date={post.date}
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
