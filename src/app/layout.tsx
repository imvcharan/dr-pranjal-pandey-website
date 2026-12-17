import type { Metadata } from "next";
import { FloatingContact } from "@/components/floating-contact";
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
    images: [
      {
        url: "/images/hero-surgical-care-poster.jpg",
        alt: "Dr. Pranjal Pandey - specialist brain and spine care in New Delhi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dr. Pranjal Pandey | Neurosurgeon in New Delhi",
    description:
      "Specialist brain and spine care in Saket, New Delhi. Contact Dr. Pranjal Pandey's clinic to ask about an appointment.",
    images: ["/images/hero-surgical-care-poster.jpg"],
  },
};

const physicianJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "Dr. Pranjal Pandey",
      inLanguage: "en-IN",
      publisher: { "@id": `${siteUrl}/#physician` },
    },
    {
      "@type": "Physician",
      "@id": `${siteUrl}/#physician`,
      name: "Dr. Pranjal Pandey",
      url: siteUrl,
      image: `${siteUrl}/images/dr-pranjal-pandey.png`,
      telephone: "+91-8800924351",
      email: "info@drpranjal.com",
      medicalSpecialty: "https://schema.org/Neurosurgery",
      address: {
        "@type": "PostalAddress",
        streetAddress: "J-203, Basement, Block J, Saket",
        addressLocality: "New Delhi",
        addressRegion: "Delhi",
        postalCode: "110017",
        addressCountry: "IN",
      },
    },
  ],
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
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(physicianJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <SiteHeader />
        {children}
        <SiteFooter />
        <FloatingContact />
      </body>
    </html>
  );
}
