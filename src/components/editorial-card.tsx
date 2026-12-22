import Image from "next/image";
import Link from "next/link";
import type { EditorialImage } from "@/lib/editorial-content";
import { treatmentOverviews } from "@/lib/treatment-overviews";

const treatmentDescriptionLimit = 160;

function truncateTreatmentDescription(description: string) {
  const normalized = description.replace(/\s+/g, " ").trim();
  if (normalized.length <= treatmentDescriptionLimit) {
    return normalized;
  }

  const truncated = normalized.slice(0, treatmentDescriptionLimit - 1);
  const lastWordBoundary = truncated.lastIndexOf(" ");
  const text = truncated.slice(
    0,
    lastWordBoundary > 0 ? lastWordBoundary : truncated.length,
  );

  return `${text.trimEnd()}…`;
}

export function EditorialCard({
  href,
  title,
  excerpt,
  treatmentSlug,
  image,
  eagerImage = false,
  label,
  date,
}: {
  href: string;
  title: string;
  excerpt: string;
  treatmentSlug?: string;
  image: EditorialImage | null;
  eagerImage?: boolean;
  label?: string;
  date?: string;
}) {
  const cardExcerpt = treatmentSlug
    ? truncateTreatmentDescription(treatmentOverviews[treatmentSlug] ?? excerpt)
    : excerpt;

  return (
    <Link className="editorial-card" href={href}>
      <span className="editorial-card-media">
        {image ? (
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading={eagerImage ? "eager" : "lazy"}
            sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1100px) 46vw, 30vw"
          />
        ) : (
          <span
            className={`editorial-card-placeholder${treatmentSlug ? " editorial-card-treatment-placeholder" : ""}`}
            aria-hidden="true"
          >
            {treatmentSlug ? null : "Brain & spine care"}
          </span>
        )}
      </span>
      <span className="editorial-card-copy">
        {label || date ? (
          <span className="editorial-card-meta">
            {label ? <span>{label}</span> : null}
            {date ? <time dateTime={date}>{date}</time> : null}
          </span>
        ) : null}
        <strong>{title}</strong>
        <span className="editorial-card-excerpt">{cardExcerpt}</span>
        <span className="editorial-card-link">Explore <span aria-hidden="true">↗</span></span>
      </span>
    </Link>
  );
}
