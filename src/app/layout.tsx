import type { Metadata } from "next";
import { Roboto_Condensed } from "next/font/google";
import { FloatingContact } from "@/components/floating-contact";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { getEditorialMetadata } from "@/lib/editorial-seo";
import "./globals.css";

const siteUrl = "https://www.drpranjal.com";
const robotoCondensed = Roboto_Condensed({
  subsets: ["latin"],
  variable: "--font-roboto-condensed",
  display: "swap",
});
const homePage = getSitePageBySlug("home");
const homeMetadata = homePage ? getEditorialMetadata(homePage) : {};
const homeTitle =
  homePage?.seoTitle ??
  "Best Neurosurgeon in Delhi | Dr. Pranjal Pandey | Brain & Spine Specialist";
const homeDescription =
  homePage?.metaDescription ??
  "Looking for the best neurosurgeon in Delhi NCR? Dr. Pranjal Pandey offers expert care for spine and brain disorders with years of surgical experience.";

export const metadata: Metadata = {
  ...homeMetadata,
  metadataBase: new URL(siteUrl),
  title: {
    default: homeTitle,
    template: "%s | Dr. Pranjal Pandey",
  },
  description: homeDescription,
  openGraph: {
    ...homeMetadata.openGraph,
    title: homePage?.ogTitle ?? homeTitle,
    description: homePage?.ogDescription ?? homeDescription,
    url: siteUrl,
    siteName: homePage?.ogSiteName ?? "Dr. Pranjal Pandey",
    locale: homePage?.ogLocale ?? "en_US",
    type: "website",
    images: homeMetadata.openGraph?.images,
  },
  twitter: {
    card: "summary_large_image",
    title: homePage?.ogTitle ?? homeTitle,
    description: homePage?.ogDescription ?? homeDescription,
    images: homeMetadata.twitter?.images,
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
      inLanguage: "en-US",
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
    <html
      className={robotoCondensed.variable}
      lang={homePage?.ogLocale?.replace("_", "-") ?? "en-IN"}
    >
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
