import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  EditorialContent,
  getEditorialHeadings,
} from "@/components/editorial-content";
import { requireEditor } from "@/lib/admin-auth";
import { findEntryById } from "@/lib/editorial-data";
import { stripFullStopsFromHeading } from "@/lib/heading-text";
import styles from "@/app/admin/admin.module.scss";

export const instant = false;

export default async function EditorialPreviewPage({
  params,
}: PageProps<"/admin/content/[id]/preview">) {
  await requireEditor();
  const { id } = await params;
  const entry = await findEntryById(id);
  if (!entry) {
    notFound();
  }
  const editorialHeadings = getEditorialHeadings(entry.content);

  return (
    <main className={styles.previewPage}>
      <div className={styles.previewToolbar}>
        <span>Private preview · {entry.published === false ? "Draft" : "Published"}</span>
        <Link href={`/admin/content/${id}/edit`}>Back to editor</Link>
      </div>
      <article className={styles.previewArticle}>
        <p className={styles.eyebrow}>{entry.type === "post" ? "Article" : "Treatment guide"}</p>
        <h1>{stripFullStopsFromHeading(entry.title)}</h1>
        <p className={styles.previewExcerpt}>{entry.excerpt}</p>
        {entry.featuredImage ? (
          <Image
            src={entry.featuredImage.src}
            alt={entry.featuredImage.alt}
            width={entry.featuredImage.width}
            height={entry.featuredImage.height}
          />
        ) : null}
        <EditorialContent
          nodes={entry.content}
          headingIds={editorialHeadings.ids}
        />
      </article>
    </main>
  );
}
