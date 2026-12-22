import Image from "next/image";
import { requireAdmin } from "@/lib/admin-auth";
import { listAdminEditorialMedia } from "@/lib/editorial-media";
import { MediaDeleteForm } from "./media-delete-form";
import styles from "../admin.module.scss";

export const instant = false;

const errors: Record<string, string> = {
  "invalid-id": "That image could not be identified.",
  "in-use": "This image is referenced by current content or saved revisions and was not deleted.",
  "not-found": "This image no longer exists. Refresh the library and try again.",
  database: "The image could not be deleted because the database is unavailable.",
};

export default async function AdminMediaPage({
  searchParams,
}: PageProps<"/admin/media">) {
  await requireAdmin();
  const [images, params] = await Promise.all([
    listAdminEditorialMedia(),
    searchParams,
  ]);
  const notice = Array.isArray(params.notice) ? params.notice[0] : params.notice;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Editorial workspace</p>
          <h1>Media library</h1>
          <p className={styles.subheading}>
            Uploads are publicly accessible immediately, including before publication. Review images and remove only those not used by content or revision history.
          </p>
        </div>
      </header>
      {notice === "deleted" ? (
        <p className={styles.notice} role="status">Unused image permanently deleted.</p>
      ) : null}
      {error && errors[error] ? (
        <p className={styles.formError} role="alert">{errors[error]}</p>
      ) : null}
      <section className={styles.panel} aria-labelledby="media-library-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>Stored uploads</p>
            <h2 id="media-library-heading">Images</h2>
          </div>
          <span className={styles.resultCount}>{images.length} images</span>
        </div>
        {images.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.entryTable}>
              <thead>
                <tr>
                  <th scope="col">Image</th>
                  <th scope="col">Alt text</th>
                  <th scope="col">Size</th>
                  <th scope="col">Usage</th>
                  <th scope="col"><span className={styles.srOnly}>Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {images.map((image) => (
                  <tr key={image.id}>
                    <td>
                      <Image
                        src={image.src}
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        sizes="80px"
                        style={{ width: 80, height: 60, objectFit: "cover" }}
                      />
                      <div className={styles.helpText}>{image.filename}</div>
                    </td>
                    <td>{image.alt}</td>
                    <td>{Math.max(1, Math.ceil(image.fileSize / 1024))} KB</td>
                    <td>{image.inUse ? "In use" : "Unused"}</td>
                    <td>
                      {image.inUse ? (
                        <span className={styles.helpText}>Keep while referenced</span>
                      ) : (
                        <MediaDeleteForm id={image.id} filename={image.filename} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>
            <h3>No uploaded images</h3>
            <p>Upload an image from the content editor to add it to this library.</p>
          </div>
        )}
      </section>
    </main>
  );
}
