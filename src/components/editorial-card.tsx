import Image from "next/image";
import Link from "next/link";
import type { EditorialImage } from "@/lib/editorial-content";

export function EditorialCard({
  href,
  title,
  excerpt,
  image,
  label,
  date,
}: {
  href: string;
  title: string;
  excerpt: string;
  image: EditorialImage | null;
  label?: string;
  date?: string;
}) {
  return (
    <Link className="editorial-card" href={href}>
      <span className="editorial-card-media">
        {image ? (
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1100px) 46vw, 30vw"
          />
        ) : (
          <span className="editorial-card-placeholder" aria-hidden="true">
            Brain &amp; spine care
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
        <span className="editorial-card-excerpt">{excerpt}</span>
        <span className="editorial-card-link">Explore <span aria-hidden="true">↗</span></span>
      </span>
    </Link>
  );
}
