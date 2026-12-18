import type { Metadata } from "next";
import AboutPage from "@/app/about/page";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";

const sourcePage = getSitePageBySlug("about-us");

export const metadata: Metadata = sourcePage
  ? getEditorialMetadata(sourcePage)
  : {
      title: "About Dr. Pranjal Pandey | Best Neurosurgeon & Spine Specialist in Delhi",
      description:
        "Learn about Dr. Pranjal Pandey, one of the best neurosurgeons in Delhi known for advanced brain and spine treatments with a patient-first approach.",
      alternates: { canonical: "/about-us/" },
    };

export default function AboutUsPage() {
  return <AboutPage />;
}
