import type { Metadata } from "next";
import Link from "next/link";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";
import { stripFullStopsFromHeading } from "@/lib/heading-text";

const sourcePage = getSitePageBySlug("thanks");

export const metadata: Metadata = {
  ...(sourcePage
    ? getEditorialMetadata(sourcePage)
    : {
        title: "Thanks",
        description: "Thanks for your inquiry. We will connect with you soon.",
        alternates: { canonical: "/thanks/" },
      }),
  title: { absolute: "Thanks for contacting Dr. Pranjal Pandey" },
  description: "Your message has been received. The clinic will contact you soon.",
  robots: { index: false, follow: true },
};

export default function ThanksPage() {
  if (!sourcePage) {
    throw new Error('Missing imported source page "thanks".');
  }

  return (
    <main className="thanks-page">
      <section className="editorial-page-hero">
        <div className="container">
          <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Thanks</span>
          </nav>
          <p className="section-eyebrow">
            <span /> Inquiry received <span />
          </p>
          <h1>{stripFullStopsFromHeading(sourcePage.title)}</h1>
          <p>{sourcePage.excerpt}</p>
          <div className="thanks-actions">
            <Link className="button button-cyan" href="/">
              Return to the home page
            </Link>
            <Link className="thanks-contact-link" href="/contact-us">
              Contact the clinic
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
