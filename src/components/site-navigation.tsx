"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type MouseEvent } from "react";

type NavigationLink = {
  label: string;
  href: string;
};

type NavigationItem = NavigationLink & {
  children?: NavigationLink[];
};

const navigation: NavigationItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about-us/" },
  {
    label: "Cerebral Disorders",
    href: "/treatments/",
    children: [
      { label: "Brain Tumors", href: "/brain-tumor-surgery-delhi/" },
      { label: "Intracranial Hemorrhage", href: "/brain-hemorrhage-treatment/" },
      {
        label: "Chronic Subdural Hematoma Treatment",
        href: "/chronic-subdural-hematoma/",
      },
      {
        label: "Hemorrhage/Ischemic Stroke",
        href: "/stroke-paralysis-treatment/",
      },
      { label: "Endoscopic Brain Surgery", href: "/endoscopic-brain-surgery/" },
      { label: "Dementia", href: "/dementia-treatment/" },
    ],
  },
  {
    label: "Spine Disorders",
    href: "/spine-disorders-treatment/",
    children: [
      { label: "Sciatica", href: "/sciatica/" },
      { label: "Lumbar PIVD", href: "/lumbar-pivd/" },
      { label: "Spondylolisthesis", href: "/spondylolisthesis/" },
      {
        label: "Cervical Spondylotic Myelopathy Treatment Delhi",
        href: "/cervical-spondylotic-myleopathy/",
      },
      {
        label: "Atlanto-Axial Dislocation Specialist Delhi",
        href: "/atlanto-axial-dislocation/",
      },
      {
        label: "Intradural Extramedullary Tumour Surgery Delhi",
        href: "/intradural-extramedullar-tumor/",
      },
      {
        label: "Minimally Invasive Spine Surgery",
        href: "/minimally-invasive-spine-surgery/",
      },
    ],
  },
  {
    label: "Nervous System",
    href: "/treatments/",
    children: [
      { label: "Migraine", href: "/migraine-treatment/" },
      { label: "Epilepsy", href: "/epilepsy-treatment/" },
      { label: "Chronic Headache", href: "/headache-treatment/" },
      {
        label: "Neurocysticercosis Specialist Delhi",
        href: "/neurocysticercosis/",
      },
      { label: "Brain Abscess", href: "/neuro-infections-treatment/" },
      { label: "Parkinson’s Disease", href: "/parkinsons-disease-treatment/" },
      { label: "Cerebral Palsy", href: "/cerebral-palsy-treatment/" },
    ],
  },
  {
    label: "Cranial Disorders",
    href: "/treatments/",
    children: [{ label: "Hydrocephalus", href: "/hydrocephalus/" }],
  },
  { label: "Blog", href: "/blog/" },
  { label: "Gallery", href: "/gallery/" },
  { label: "Contact", href: "/contact-us/" },
];

function getPath(href: string) {
  return href.replace(/\/+$/, "") || "/";
}

function NavigationLinkList({ pathname }: { pathname: string | null }) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  function closeNavigation(event: MouseEvent<HTMLAnchorElement>) {
    const mobileNavigation = event.currentTarget.closest(
      "details.mobile-navigation",
    );
    if (mobileNavigation instanceof HTMLDetailsElement) {
      mobileNavigation.open = false;
    }

    setOpenMenu(null);
  }

  return (
    <ul className="site-navigation-list">
      {navigation.map((item) => {
        const isActive =
          pathname !== null &&
          pathname === getPath(item.href) &&
          item.href !== "/treatments/";
        const hasActiveChild = item.children?.some(
          (child) => pathname !== null && pathname === getPath(child.href),
        );
        const isOpen = openMenu === item.label;
        const submenuId = `site-navigation-${item.label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}`;

        return (
          <li
            className={`site-navigation-item${isOpen ? " open" : ""}`}
            key={item.label}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" && item.children?.length) {
                setOpenMenu(item.label);
              }
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse" && item.children?.length) {
                setOpenMenu((current) =>
                  current === item.label ? null : current,
                );
              }
            }}
          >
            <div className="site-navigation-link-row">
              <Link
                href={item.href}
                className={isActive || hasActiveChild ? "active" : undefined}
                aria-current={isActive ? "page" : undefined}
                onClick={closeNavigation}
              >
                {item.label}
              </Link>
              {item.children?.length ? (
                <button
                  type="button"
                  className="site-navigation-toggle"
                  aria-label={`Toggle ${item.label} submenu`}
                  aria-controls={submenuId}
                  aria-expanded={isOpen}
                  onClick={() => setOpenMenu(isOpen ? null : item.label)}
                >
                  <span aria-hidden="true" />
                </button>
              ) : null}
            </div>
            {item.children?.length ? (
              <ul className="site-navigation-submenu" id={submenuId}>
                {item.children.map((child) => {
                  const isChildActive =
                    pathname !== null && pathname === getPath(child.href);

                  return (
                    <li key={child.label}>
                      <Link
                        href={child.href}
                        className={isChildActive ? "active" : undefined}
                        aria-current={isChildActive ? "page" : undefined}
                        onClick={closeNavigation}
                      >
                        {child.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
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
