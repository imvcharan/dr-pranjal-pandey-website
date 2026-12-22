"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type {
  EditorialEntry,
  EditorialImage,
  TreatmentSection,
} from "@/lib/editorial-content";
import {
  buildTreatmentSectionsFromLegacy,
  getEmptyTreatmentSections,
} from "@/lib/treatment-sections";
import {
  saveBlogEntryAction,
  saveTreatmentEntryAction,
} from "@/app/admin/actions";
import { uploadEditorialMediaAction } from "@/app/admin/media-actions";
import { EditorialContentEditor } from "./content-editor";
import { TreatmentSectionsEditor } from "./treatment-sections-editor";
import styles from "./admin.module.scss";

export function EditorialFormClient({
  entry,
  entryType,
  content,
  images,
  defaultPublishAtLocal,
  defaultTimezone,
}: {
  entry?: EditorialEntry;
  entryType: EditorialEntry["type"];
  content: NonNullable<EditorialEntry["content"]>;
  images: EditorialImage[];
  defaultPublishAtLocal: string;
  defaultTimezone: string;
}) {
  const [state, action, pending] = useActionState(
    entryType === "treatment" ? saveTreatmentEntryAction : saveBlogEntryAction,
    {},
  );
  const [uploadState, uploadAction, uploadPending] = useActionState(
    uploadEditorialMediaAction,
    {},
  );
  const [title, setTitle] = useState(entry?.title ?? "");
  const [treatmentSections] = useState<TreatmentSection[]>(() => {
    if (entry?.type === "treatment" && entry.treatmentSections !== undefined) {
      return entry.treatmentSections ?? buildTreatmentSectionsFromLegacy(
        entry.title,
        content,
        entry.featuredImage,
        entry.slug,
      );
    }
    return entryType === "treatment"
      ? buildTreatmentSectionsFromLegacy(
          entry?.title ?? "",
          content,
          entry?.featuredImage,
          entry?.slug,
        )
      : getEmptyTreatmentSections();
  });
  const [slug, setSlug] = useState(entry?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(entry?.slug));
  const [published, setPublished] = useState(entry?.published ?? false);

  const availableImages = uploadState.image
    ? [
        uploadState.image,
        ...images.filter((image) => image.src !== uploadState.image?.src),
      ]
    : images;
  function updateTitle(value: string) {
    setTitle(value);
    if (!slugEdited) {
      setSlug(
        value
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 191),
      );
    }
  }

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>
            {entryType === "treatment" ? "Treatment management" : "Blog management"}
          </p>
          <h1>
            {entry
              ? entryType === "treatment" ? "Edit treatment" : "Edit blog post"
              : entryType === "treatment" ? "Create treatment" : "Create blog post"}
          </h1>
          <p className={styles.subheading}>
            {entryType === "treatment"
              ? "Manage this treatment page separately from blog posts."
              : "Manage this blog post separately from treatment pages."}
          </p>
        </div>
        {entry?.id ? (
          <div className={styles.formHeaderActions}>
            <Link href={`/admin/content/${entry.id}/history`}>Revision history</Link>
            <Link href={`/admin/content/${entry.id}/preview`} target="_blank">
              Preview
            </Link>
          </div>
        ) : null}
      </header>
      <section
        className={`${styles.panel} ${styles.mediaUploadPanel}`}
        aria-labelledby="featured-image-heading"
      >
        <div className={styles.mediaUploadIntro}>
          <h2 id="featured-image-heading">Featured image</h2>
          <p>
            Choose an existing library image or upload a new one. Uploads are public immediately,
            including drafts; use only cleared images and never upload patient-identifiable or
            confidential images.
          </p>
        </div>
        <label className={`${styles.field} ${styles.mediaLibraryField}`}>
          Choose from library
          <select
            key={uploadState.image?.src ?? "featured-image"}
            name="featuredImage"
            form="editorial-entry-form"
            defaultValue={
              uploadState.image
                ? JSON.stringify(uploadState.image)
                : entry?.featuredImage
                  ? JSON.stringify(entry.featuredImage)
                  : ""
            }
          >
            <option value="">No featured image</option>
            {availableImages.map((image) => (
              <option key={image.src} value={JSON.stringify(image)}>
                {image.alt || image.src}
              </option>
            ))}
          </select>
          <span className={styles.helpText}>
            An uploaded image is selected automatically.
          </span>
        </label>
        <form action={uploadAction} className={styles.mediaUploadForm}>
          <label className={styles.field}>
            Upload new image (PNG, JPEG or WebP, up to 5 MB)
            <input name="file" type="file" accept="image/png,image/jpeg,image/webp" required />
          </label>
          <label className={styles.field}>
            Alternative text
            <input name="altText" maxLength={500} required />
          </label>
          {uploadState.error ? <p className={styles.formError} role="alert">{uploadState.error}</p> : null}
          <button className={styles.secondaryButton} type="submit" disabled={uploadPending}>
            {uploadPending ? "Uploading…" : "Upload and select"}
          </button>
        </form>
      </section>
      <form
        id="editorial-entry-form"
        action={action}
        className={`${styles.panel} ${styles.formPanel}`}
      >
        <input type="hidden" name="type" value={entryType} />
        {entry ? <input type="hidden" name="id" value={entry.id} /> : null}
        <div className={styles.formGrid}>
          <label className={styles.field}>
            Publish date and time
            <input
              name="publishAtLocal"
              type="datetime-local"
              defaultValue={defaultPublishAtLocal}
              required
            />
          </label>
          <label className={styles.field}>
            Timezone
            <select name="timezone" defaultValue={defaultTimezone}>
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="Europe/London">Europe/London</option>
              <option value="America/New_York">America/New_York</option>
            </select>
            <span className={styles.helpText}>
              Scheduled publishing uses this timezone and runs automatically.
            </span>
          </label>
          <label className={`${styles.field} ${styles.wideField}`}>
            Title
            <input
              name="title"
              value={title}
              onChange={(event) => updateTitle(event.target.value)}
              maxLength={255}
              required
            />
          </label>
          <label className={`${styles.field} ${styles.wideField}`}>
            URL slug
            <input
              name="slug"
              value={slug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value);
              }}
              maxLength={191}
              required
            />
            <span className={styles.helpText}>
              Public URL: /your-slug/. Use lowercase letters, numbers and hyphens.
            </span>
          </label>
          <label className={`${styles.field} ${styles.wideField}`}>
            SEO title
            <input
              name="seoTitle"
              defaultValue={entry?.seoTitle}
              maxLength={255}
              placeholder={title || "Leave blank to use the page title"}
            />
            <span className={styles.helpText}>
              Optional search-result title. Keep it specific and readable; avoid repeating keywords.
            </span>
          </label>
          <label className={styles.field}>
            Meta description
            <textarea
              name="metaDescription"
              defaultValue={entry?.metaDescription}
              maxLength={320}
              placeholder="Leave blank to use the article excerpt"
            />
            <span className={styles.helpText}>
              Aim for a useful, page-specific summary of about 150-160 characters.
            </span>
          </label>
          <label className={styles.field}>
            Focus query
            <input
              name="focusKeyword"
              defaultValue={entry?.focusKeyword}
              maxLength={191}
              placeholder="e.g. migraine specialist in Delhi"
            />
            <span className={styles.helpText}>
              Editorial planning only; this is not emitted as a keywords meta tag.
            </span>
          </label>
          {entryType === "post" ? (
            <label className={styles.field}>
              Blog category
              <input
                name="category"
                defaultValue={entry?.type === "post" ? entry.category : ""}
                maxLength={120}
                required
              />
            </label>
          ) : null}
          <label className={`${styles.field} ${styles.wideField}`}>
            {entryType === "treatment"
              ? "Treatment page introduction"
              : "Blog summary"}
            <textarea name="excerpt" defaultValue={entry?.excerpt} maxLength={5000} required />
            {entryType === "treatment" ? (
              <span className={styles.helpText}>
                A short, treatment-specific summary shown beneath the page title.
              </span>
            ) : null}
          </label>
          {entryType === "post" ? (
            <EditorialContentEditor content={content} images={availableImages} />
          ) : (
            <>
              <input
                type="hidden"
                name="contentJson"
                value={JSON.stringify(content)}
              />
              <TreatmentSectionsEditor
                title={title || entry?.title || "Treatment"}
                sections={treatmentSections}
                images={availableImages}
              />
            </>
          )}
        </div>
        {state.error ? <p className={styles.formError} role="alert">{state.error}</p> : null}
        <label className={styles.checkbox}>
          <input
            name="published"
            type="checkbox"
            checked={published}
            onChange={(event) => setPublished(event.target.checked)}
          />
          Publish at the selected date and time
        </label>
        <p className={styles.helpText}>
          A future time schedules automatic publishing. A past or current time
          makes this content public when you save.
        </p>
        <div className={styles.formActions}>
          <button className={styles.primaryButton} type="submit" disabled={pending}>
            {pending
              ? "Saving…"
              : entry
                ? "Save changes"
                : published
                  ? "Schedule / publish"
                  : "Save draft"}
          </button>
          <Link
            className={styles.secondaryButton}
            href={`/admin/library?type=${entryType}#entry-list-heading`}
          >
            Cancel
          </Link>
        </div>
        {entry?.id ? (
          <p className={styles.helpText}>
            Save changes first to update what appears on the preview page.
          </p>
        ) : (
          <p className={styles.helpText}>Save this item first to preview it.</p>
        )}
      </form>
    </main>
  );
}
