"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorialCard } from "@/components/editorial-card";
import type { EditorialImage } from "@/lib/editorial-content";
import type { EditorialSummary } from "@/lib/editorial-data";

function ChevronIcon({ direction }: { direction: "previous" | "next" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      {direction === "previous" ? (
        <path d="m15 5-7 7 7 7" />
      ) : (
        <path d="m9 5 7 7-7 7" />
      )}
    </svg>
  );
}

export function EditorialRelatedCarousel({
  entries,
  treatmentCardImages,
}: {
  entries: EditorialSummary[];
  treatmentCardImages: Record<string, EditorialImage>;
}) {
  const isArticleOnly = entries.every((entry) => entry.type === "post");
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const updateScrollControls = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    setCanScrollPrevious(track.scrollLeft > 4);
    setCanScrollNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    updateScrollControls();
    track.addEventListener("scroll", updateScrollControls, { passive: true });
    window.addEventListener("resize", updateScrollControls);

    return () => {
      track.removeEventListener("scroll", updateScrollControls);
      window.removeEventListener("resize", updateScrollControls);
    };
  }, [updateScrollControls]);

  function scrollEntries(direction: "previous" | "next") {
    const track = trackRef.current;
    const firstCard = track?.querySelector<HTMLElement>(
      ".editorial-related-carousel-item",
    );
    if (!track || !firstCard) return;

    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    const distance = firstCard.getBoundingClientRect().width + gap;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

    track.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior,
    });
  }

  return (
    <div className="editorial-related-carousel">
      <div className="editorial-related-carousel-toolbar">
        <span>
          <strong>{entries.length}</strong>{" "}
          {entries.length === 1 ? "recommended read" : "recommended reads"}
        </span>
        <div
          className="editorial-related-carousel-controls"
          role="group"
          aria-label="Related content controls"
        >
          <button
            type="button"
            aria-label="Show previous related content"
            onClick={() => scrollEntries("previous")}
            disabled={!canScrollPrevious}
          >
            <ChevronIcon direction="previous" />
          </button>
          <button
            type="button"
            aria-label="Show next related content"
            onClick={() => scrollEntries("next")}
            disabled={!canScrollNext}
          >
            <ChevronIcon direction="next" />
          </button>
        </div>
      </div>
      <div
        className="editorial-related-carousel-track"
        ref={trackRef}
        role="list"
        aria-label={
          isArticleOnly ? "Related articles" : "Related articles and treatment guides"
        }
      >
        {entries.map((entry) => (
          <div className="editorial-related-carousel-item" key={entry.slug} role="listitem">
            <EditorialCard
              href={`/${entry.slug}`}
              title={entry.title}
              excerpt={entry.excerpt}
              treatmentSlug={entry.type === "treatment" ? entry.slug : undefined}
              image={
                entry.type === "treatment"
                  ? treatmentCardImages[entry.slug] ?? null
                  : entry.featuredImage
              }
              label={entry.type === "post" ? "Article" : "Treatment guide"}
              date={entry.type === "post" ? entry.date : undefined}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
