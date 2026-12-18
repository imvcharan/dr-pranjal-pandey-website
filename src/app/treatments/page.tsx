import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { EditorialCard } from "@/components/editorial-card";
import { SiteLoading } from "@/components/site-loading";
import { listPublicEditorialEntries } from "@/lib/editorial-data";

const siteUrl = "https://www.drpranjal.com";

export const metadata: Metadata = {
  title: "Brain & Spine Treatment Guides in Delhi",
  description:
    "Explore the brain, spine and neurological conditions treated by Dr. Pranjal Pandey in New Delhi.",
  alternates: { canonical: "/treatments/" },
  openGraph: {
    title: "Brain, Spine & Nerve Treatments",
    description:
      "Treatment information for brain, spine and neurological conditions from Dr. Pranjal Pandey.",
    url: `${siteUrl}/treatments/`,
    siteName: "Dr. Pranjal Pandey",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${siteUrl}/images/site-content/what-can-be-the-advanced-care-for-your-brain-spine-1024x576-e7780ac33f.jpg`,
        alt: "Advanced brain and spine care at Dr. Pranjal Pandey's clinic",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Brain, Spine & Nerve Treatments",
    description:
      "Treatment information for brain, spine and neurological conditions from Dr. Pranjal Pandey.",
    images: [
      `${siteUrl}/images/site-content/what-can-be-the-advanced-care-for-your-brain-spine-1024x576-e7780ac33f.jpg`,
    ],
  },
};

export default function TreatmentsIndexPage() {
  return (
    <Suspense
      fallback={
        <SiteLoading
          title="Specialist brain & spine care"
          message="Preparing the treatment guides for you."
        />
      }
    >
      <TreatmentsIndexContent />
    </Suspense>
  );
}

async function TreatmentsIndexContent() {
  const treatments = (await listPublicEditorialEntries()).filter(
    (entry) => entry.type === "treatment",
  );

  return (
    <main className="editorial-listing-page">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "Treatments", url: `${siteUrl}/treatments/` },
        ]}
      />
      <section className="editorial-page-hero">
        <div className="container">
          <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Treatments</span>
          </nav>
          <p className="section-eyebrow"><span /> Specialist care <span /></p>
          <h1>Brain, Spine &amp; Nerve Care</h1>
          <p>
            Browse information about the conditions and treatment options
            covered by the clinic. Your care plan should always be discussed
            with a qualified clinician.
          </p>
        </div>
      </section>

      <section className="editorial-list-section" aria-labelledby="treatment-list-title">
        <div className="container">
          <div className="editorial-section-heading">
            <div>
              <p className="section-eyebrow"><span /> Conditions &amp; care <span /></p>
              <h2 id="treatment-list-title">Treatment guides</h2>
            </div>
            <span className="editorial-count">{treatments.length} guides</span>
          </div>
          <div className="editorial-card-grid">
            {treatments.map((treatment) => (
              <EditorialCard
                key={treatment.slug}
                href={`/${treatment.slug}`}
                title={treatment.title}
                excerpt={treatment.excerpt}
                image={treatment.featuredImage}
                label="Treatment guide"
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
