import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EditorialCard } from "@/components/editorial-card";
import { listPublicEditorialEntries } from "@/lib/editorial-data";

const siteUrl = "https://www.drpranjal.com";

export const metadata: Metadata = {
  title: "Brain, Spine & Nerve Treatments",
  description:
    "Explore the brain, spine and neurological conditions treated by Dr. Pranjal Pandey in New Delhi.",
  alternates: { canonical: "/treatments/" },
  openGraph: {
    title: "Brain, Spine & Nerve Treatments",
    description:
      "Treatment information for brain, spine and neurological conditions from Dr. Pranjal Pandey.",
    url: `${siteUrl}/treatments/`,
  },
};

export default function TreatmentsIndexPage() {
  return (
    <Suspense fallback={<main className="container">Loading treatment guides...</main>}>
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
                href={`/${treatment.slug}/`}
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
