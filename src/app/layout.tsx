import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const siteUrl = "https://www.drpranjal.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Dr. Pranjal Pandey | Neurosurgeon in New Delhi",
    template: "%s | Dr. Pranjal Pandey",
  },
  description:
    "Consult Dr. Pranjal Pandey, neurosurgeon in Saket, New Delhi, for specialist brain, spine and nerve care. Call to enquire about an appointment.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Dr. Pranjal Pandey | Neurosurgeon in New Delhi",
    description:
      "Specialist brain and spine care in New Delhi, guided by experience and a patient-first approach.",
    url: siteUrl,
    siteName: "Dr. Pranjal Pandey",
    locale: "en_IN",
    type: "website",
  },
};

const physicianJsonLd = {
  "@context": "https://schema.org",
  "@type": "Physician",
  name: "Dr. Pranjal Pandey",
  url: siteUrl,
  telephone: "+91-8800924351",
  email: "info@drpranjal.com",
  medicalSpecialty: "Neurosurgery",
  address: {
    "@type": "PostalAddress",
    streetAddress: "J-203, Basement, Block J, Saket",
    addressLocality: "New Delhi",
    addressRegion: "Delhi",
    postalCode: "110017",
    addressCountry: "IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(physicianJsonLd) }}
        />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
