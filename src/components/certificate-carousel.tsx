"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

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
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () =>
      setPrefersReducedMotion(motionPreference.matches);
    const updatePageVisibility = () =>
      setIsPageVisible(document.visibilityState === "visible");

    updateMotionPreference();
    updatePageVisibility();
    motionPreference.addEventListener("change", updateMotionPreference);
    document.addEventListener("visibilitychange", updatePageVisibility);

    return () => {
      motionPreference.removeEventListener("change", updateMotionPreference);
      document.removeEventListener("visibilitychange", updatePageVisibility);
    };
  }, []);

  useEffect(() => {
    if (
      certificates.length < 2 ||
      !isPlaying ||
      isHovered ||
      isFocused ||
      !isPageVisible ||
      prefersReducedMotion
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % certificates.length);
    }, 6500);

    return () => window.clearInterval(intervalId);
  }, [
    certificates.length,
    isFocused,
    isHovered,
    activeIndex,
    isPageVisible,
    isPlaying,
    prefersReducedMotion,
  ]);

  if (certificates.length === 0) {
    return null;
  }

  const currentIndex = activeIndex % certificates.length;
  const activeCertificate = certificates[currentIndex];
  if (!activeCertificate) {
    return null;
  }

  const isAutoplayActive =
    isPlaying &&
    !isHovered &&
    !isFocused &&
    isPageVisible &&
    !prefersReducedMotion;

  function showCertificate(index: number) {
    setActiveIndex((index + certificates.length) % certificates.length);
  }

  const autoStatus = prefersReducedMotion
    ? "Autoplay off for reduced motion"
    : isAutoplayActive
      ? "Silent autoplay"
      : isPlaying
        ? "Paused while viewing"
        : "Autoplay paused";

  return (
    <div
      className={`certificate-showcase${activeCertificate.category === "Recognition" ? " is-recognition" : ""}`}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
          return;
        }
        setIsFocused(false);
      }}
      onFocusCapture={() => setIsFocused(true)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="region"
      aria-label="Certificate and recognition showcase"
    >
      <div className="certificate-showcase-stage" aria-live="off">
        <div
          aria-hidden="true"
          className="certificate-showcase-ambient"
          style={{ backgroundImage: `url("${activeCertificate.image}")` }}
        />
        <span className="certificate-showcase-edition" aria-hidden="true">
          VERIFIED CREDENTIALS
        </span>
        <span className="certificate-showcase-index" aria-hidden="true">
          {String(currentIndex + 1).padStart(2, "0")}
          <span> / {String(certificates.length).padStart(2, "0")}</span>
        </span>
        <button
          className="certificate-showcase-arrow certificate-showcase-arrow-previous"
          type="button"
          aria-label="Show previous certificate"
          onClick={() => showCertificate(currentIndex - 1)}
        >
          <ChevronIcon direction="previous" />
        </button>
        <div className="certificate-showcase-frame" key={activeCertificate.image}>
          <a
            className="certificate-showcase-image-link"
            href={activeCertificate.image}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${activeCertificate.title} in full size`}
          >
            <Image
              src={activeCertificate.image}
              alt={activeCertificate.alt}
              fill
              priority={currentIndex === 0}
              sizes="(max-width: 760px) calc(100vw - 64px), (max-width: 1100px) 58vw, 680px"
            />
            <span className="certificate-showcase-open" aria-hidden="true">
              View full size <span>↗</span>
            </span>
          </a>
        </div>
        <button
          className="certificate-showcase-arrow certificate-showcase-arrow-next"
          type="button"
          aria-label="Show next certificate"
          onClick={() => showCertificate(currentIndex + 1)}
        >
          <ChevronIcon direction="next" />
        </button>
      </div>

      <div className="certificate-showcase-details">
        <div className="certificate-showcase-caption">
          <span className="certificate-showcase-category">
            <span aria-hidden="true" />
            {activeCertificate.category}
          </span>
          <h3 key={activeCertificate.title}>{activeCertificate.title}</h3>
        </div>
        <div className="certificate-showcase-controls">
          <span className="certificate-showcase-status">
            <span
              aria-hidden="true"
              className={isAutoplayActive ? "is-active" : ""}
            />
            {autoStatus}
          </span>
          <div
            className="certificate-carousel-buttons"
            role="group"
            aria-label="Certificate playback controls"
          >
            <button
              className="certificate-carousel-button"
              type="button"
              aria-label={
                prefersReducedMotion
                  ? "Autoplay disabled by reduced-motion preference"
                  : isPlaying
                    ? "Pause automatic certificate playback"
                    : "Resume automatic certificate playback"
              }
              aria-pressed={isPlaying && !prefersReducedMotion}
              disabled={prefersReducedMotion}
              onClick={() => {
                const shouldPlay = !isPlaying;
                setIsPlaying(shouldPlay);
                if (shouldPlay) {
                  setIsFocused(false);
                }
              }}
            >
              <PlaybackIcon playing={isPlaying && !prefersReducedMotion} />
            </button>
          </div>
        </div>
      </div>

      <div className="certificate-showcase-progress" role="group" aria-label="Choose a certificate">
        {certificates.map((certificate, index) => (
          <button
            aria-current={activeCertificate.image === certificate.image ? "step" : undefined}
            aria-label={`Show ${certificate.title}`}
            className={
              activeCertificate.image === certificate.image
                ? "certificate-showcase-step is-active"
                : "certificate-showcase-step"
            }
            key={certificate.image}
            onClick={() => showCertificate(index)}
            type="button"
          >
            <span />
          </button>
        ))}
      </div>
    </div>
  );
}

function PlaybackIcon({ playing }: { playing: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      {playing ? (
        <path d="M8 5v14M16 5v14" />
      ) : (
        <path d="m8 5 11 7-11 7V5Z" />
      )}
    </svg>
  );
}
