import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { galleryImages } from "@/lib/editorial-content";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { LegacySourceContent } from "@/components/legacy-source-content";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";

const galleryCaptions = [
  "Consultation and examination room",
  "Clinic consultation space",
  "NeuroMind TMS Centre reception",
  "Patient waiting lounge",
  "Surgical team at work",
  "Clinic lounge",
];

const siteUrl = "https://www.drpranjal.com";
const sourcePage = getSitePageBySlug("gallery");

export const metadata: Metadata = sourcePage
  ? getEditorialMetadata(sourcePage)
  : {
      title: "Clinic & Surgery Gallery",
      description:
        "View local photographs of the NeuroMind TMS Centre and neurosurgical care.",
      alternates: { canonical: "/gallery/" },
      openGraph: {
        title: "Clinic & Surgery Gallery",
        description:
          "Photographs of the NeuroMind TMS Centre and neurosurgical care.",
        url: `${siteUrl}/gallery/`,
        siteName: "Dr. Pranjal Pandey",
        locale: "en_IN",
        type: "website",
        images: [
          {
            url: `${siteUrl}/images/site-content/neuromind-tms-001e-89b445d597.jpg`,
            alt: "Inside the NeuroMind TMS Centre",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: "Clinic & Surgery Gallery",
        description:
          "Photographs of the NeuroMind TMS Centre and neurosurgical care.",
        images: [`${siteUrl}/images/site-content/neuromind-tms-001e-89b445d597.jpg`],
      },
    };

export default function GalleryPage() {
  return (
    <main className="editorial-listing-page">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "Gallery", url: `${siteUrl}/gallery/` },
        ]}
      />
      <section className="editorial-page-hero">
        <div className="container">
          <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Gallery</span>
          </nav>
          <p className="section-eyebrow"><span /> Inside the clinic <span /></p>
          <h1>Clinic &amp; Care Gallery</h1>
          <p>
            A look inside the NeuroMind TMS Centre and the people and spaces
            involved in specialist care.
          </p>
        </div>
      </section>

      <section className="gallery-section" aria-label="Clinic and surgery photographs">
        <div className="container">
          <div className="gallery-grid">
            {galleryImages.map((image, index) => {
              const caption = galleryCaptions[index] ?? image.alt;
              return (
                <figure className="gallery-card" key={image.src}>
                  <a
                    className="gallery-image"
                    href={image.src}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open full-size image: ${caption}`}
                  >
                    <Image
                      src={image.src}
                      alt={caption}
                      fill
                      sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw"
                    />
                    <span className="gallery-view-indicator" aria-hidden="true">↗</span>
                  </a>
                  <figcaption>
                    <span className="gallery-index">0{index + 1}</span>
                    <span>{caption}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>
      <LegacySourceContent slug="gallery" omitImages />
    </main>
  );
}
