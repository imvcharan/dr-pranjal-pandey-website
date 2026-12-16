"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type Certificate = {
  title: string;
  category: string;
  image: string;
  alt: string;
};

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

export function CertificateCarousel({
  certificates,
}: {
  certificates: Certificate[];
}) {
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

  function scrollCertificates(direction: "previous" | "next") {
    const track = trackRef.current;
    const firstCard = track?.querySelector<HTMLElement>(".certificate-card");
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
    <div className="certificate-carousel">
      <div className="certificate-carousel-toolbar">
        <span className="certificate-count">
          <strong>{certificates.length}</strong>
          <span>documents &amp; recognitions</span>
        </span>
        <div className="certificate-carousel-buttons" role="group" aria-label="Certificate gallery controls">
          <button
            className="certificate-carousel-button"
            type="button"
            aria-label="Show previous certificate"
            onClick={() => scrollCertificates("previous")}
            disabled={!canScrollPrevious}
          >
            <ChevronIcon direction="previous" />
          </button>
          <button
            className="certificate-carousel-button"
            type="button"
            aria-label="Show next certificate"
            onClick={() => scrollCertificates("next")}
            disabled={!canScrollNext}
          >
            <ChevronIcon direction="next" />
          </button>
        </div>
      </div>
      <div
        className="certificate-track"
        ref={trackRef}
        role="list"
        aria-label="Certificates and recognition"
      >
        {certificates.map((certificate) => (
          <a
            className={`certificate-card${certificate.category === "Recognition" ? " certificate-card-award" : ""}`}
            href={certificate.image}
            key={certificate.image}
            target="_blank"
            rel="noreferrer"
            aria-label={`View ${certificate.title} at full size`}
            role="listitem"
          >
            <span className="certificate-image">
              <Image
                src={certificate.image}
                alt={certificate.alt}
                fill
                sizes="(max-width: 760px) calc(100vw - 56px), (max-width: 1040px) 32vw, 26vw"
              />
              <span className="certificate-image-action" aria-hidden="true">↗</span>
            </span>
            <span className="certificate-card-copy">
              <span>{certificate.category}</span>
              <strong>{certificate.title}</strong>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
