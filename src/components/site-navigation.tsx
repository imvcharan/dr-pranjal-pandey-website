"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Treatments", href: "/treatments/" },
  { label: "Blog", href: "/blog/" },
  { label: "FAQs", href: "/faqs" },
  { label: "Patient Stories", href: "/patient-stories" },
  { label: "Gallery", href: "/gallery/" },
  { label: "About", href: "/about-us" },
  { label: "Contact", href: "/contact-us" },
];

function NavigationLinkList({ pathname }: { pathname: string | null }) {
  return (
    <>
      {navigation.map((item) => {
        const pagePath = item.href.split("#")[0].replace(/\/+$/, "") || "/";
        const isActive =
          pathname !== null &&
          !item.href.includes("#") &&
          pathname === pagePath;
        return (
          <Link
            href={item.href}
            key={item.label}
            className={isActive ? "active" : undefined}
            aria-current={isActive ? "page" : undefined}
            onClick={(event) => {
              const mobileMenu = event.currentTarget.closest("details.mobile-navigation");
              if (mobileMenu instanceof HTMLDetailsElement) {
                mobileMenu.open = false;
              }
            }}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

function ActiveNavigationLinkList() {
  return <NavigationLinkList pathname={usePathname()} />;
}

export function SiteNavigationLinks() {
  return (
    <Suspense fallback={<NavigationLinkList pathname={null} />}>
      <ActiveNavigationLinkList />
    </Suspense>
  );
}
