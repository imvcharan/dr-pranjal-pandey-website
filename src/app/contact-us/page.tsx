import type { Metadata } from "next";
import AppointmentsPage from "@/app/appointments/page";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";

const sourcePage = getSitePageBySlug("contact-us");

export const metadata: Metadata = sourcePage
  ? getEditorialMetadata(sourcePage)
  : {
      title: "Contact Dr. Pranjal Pandey | Book Appointment with Neurosurgeon in Delhi",
      description:
        "Need expert care for spine or brain issues? Contact Dr. Pranjal Pandey – top neurosurgeon in Delhi. Book your consultation online or visit the clinic.",
      alternates: { canonical: "/contact-us/" },
    };

export default function ContactUsPage() {
  return <AppointmentsPage />;
}
