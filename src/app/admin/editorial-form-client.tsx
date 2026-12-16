"use client";

import Link from "next/link";
import { useActionState } from "react";
import type {
  EditorialContentNode,
  EditorialEntry,
  EditorialImage,
} from "@/lib/editorial-content";
import { saveEditorialEntryAction } from "@/app/admin/actions";
import styles from "./admin.module.scss";

export function EditorialFormClient({
  entry,
  content,
  contentText,
  hasRichFormatting,
  images,
  defaultDate,
}: {
  entry?: EditorialEntry;
  content: EditorialContentNode[];
  contentText: string;
  hasRichFormatting: boolean;
  images: EditorialImage[];
  defaultDate: string;
}) {
  const [state, action, pending] = useActionState(saveEditorialEntryAction, {});

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Editorial workspace</p>
          <h1>{entry ? "Edit content" : "Create content"}</h1>
          <p className={styles.subheading}>
            Draft an article or a treatment guide for the public site.
          </p>
        </div>
      </header>
      <form action={action} className={`${styles.panel} ${styles.formPanel}`}>
        {entry ? <input type="hidden" name="id" value={entry.id} /> : null}
        <input type="hidden" name="contentOriginal" value={JSON.stringify(content)} />
        <div className={styles.formGrid}>
          <label className={styles.field}>
            Content type
            <select name="type" defaultValue={entry?.type ?? "post"}>
              <option value="post">Article</option>
              <option value="treatment">Treatment guide</option>
            </select>
          </label>
          <label className={styles.field}>
            Publication date
            <input name="date" type="date" defaultValue={defaultDate} required />
            <span className={styles.helpText}>
              Published entries become visible on this date; future dates schedule publication.
            </span>
          </label>
          <label className={`${styles.field} ${styles.wideField}`}>
            Title
            <input name="title" defaultValue={entry?.title} maxLength={255} required />
          </label>
          <label className={`${styles.field} ${styles.wideField}`}>
            URL slug
            <input name="slug" defaultValue={entry?.slug} maxLength={191} required />
            <span className={styles.helpText}>
              Public URL: /your-slug/. Use lowercase letters, numbers and hyphens.
            </span>
          </label>
          <label className={styles.field}>
            Category
            <input
              name="category"
              defaultValue={entry?.type === "post" ? entry.category : ""}
              maxLength={120}
            />
          </label>
          <label className={`${styles.field} ${styles.wideField}`}>
            Featured image
            <select
              name="featuredImage"
              defaultValue={entry?.featuredImage ? JSON.stringify(entry.featuredImage) : ""}
            >
              <option value="">No featured image</option>
              {images.map((image) => (
                <option key={image.src} value={JSON.stringify(image)}>
                  {image.alt || image.src}
                </option>
              ))}
            </select>
            <span className={styles.helpText}>
              Select an image already in the site library. Uploads are not enabled in this local
              version.
            </span>
          </label>
          <label className={`${styles.field} ${styles.wideField}`}>
            Search / card excerpt
            <textarea name="excerpt" defaultValue={entry?.excerpt} maxLength={5000} required />
          </label>
          <div className={`${styles.field} ${styles.wideField}`}>
            <label htmlFor="contentText">Article content</label>
            <textarea
              id="contentText"
              name="contentText"
              defaultValue={contentText}
              required
              style={{ minHeight: 260 }}
            />
            <span className={styles.helpText}>
              Separate paragraphs with a blank line. If you change this text, existing formatting,
              links and inline images will be replaced with plain paragraphs.
            </span>
            {hasRichFormatting ? (
              <label className={styles.checkbox}>
                <input name="replaceFormatting" type="checkbox" />
                I understand this removes existing headings, links, lists and inline images.
              </label>
            ) : null}
          </div>
        </div>
        {state.error ? <p className={styles.formError} role="alert">{state.error}</p> : null}
        <label className={styles.checkbox}>
          <input name="published" type="checkbox" defaultChecked={entry?.published ?? false} />
          Publish on the selected date
        </label>
        <div className={styles.formActions}>
          <button className={styles.primaryButton} type="submit" disabled={pending}>
            {pending ? "Saving..." : entry ? "Save changes" : "Save draft"}
          </button>
          <Link className={styles.secondaryButton} href="/admin">Cancel</Link>
        </div>
      </form>
    </main>
  );
}
