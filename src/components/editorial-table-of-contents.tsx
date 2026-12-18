"use client";

import { useEffect, useState } from "react";
import type { EditorialHeading } from "@/components/editorial-content";

export function EditorialTableOfContents({
  headings,
}: {
  headings: EditorialHeading[];
}) {
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 650px)");
    const updateOpenState = () => setIsOpen(!mobileQuery.matches);
    updateOpenState();
    mobileQuery.addEventListener("change", updateOpenState);
    return () => mobileQuery.removeEventListener("change", updateOpenState);
  }, []);

  return (
    <details
      className="editorial-toc-card"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary>
        <span className="editorial-sidebar-eyebrow">Reading guide</span>
        <strong>On this page</strong>
      </summary>
      <nav className="editorial-toc" aria-label="Table of contents">
        <a href="#article-overview">Overview</a>
        {headings.map((heading) => (
          <a
            className={heading.level === 3 ? "editorial-toc-subheading" : undefined}
            href={`#${heading.id}`}
            key={heading.id}
          >
            {heading.title}
          </a>
        ))}
        <a href="#important-medical-note">Important note</a>
      </nav>
    </details>
  );
}
