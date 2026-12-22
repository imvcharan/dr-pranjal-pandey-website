import Link from "next/link";
import {
  toggleEditorialEntryAction,
} from "@/app/admin/actions";
import { DeleteEntryForm } from "@/app/admin/delete-entry-form";
import { BulkActions } from "@/app/admin/bulk-actions";
import { requireAdmin } from "@/lib/admin-auth";
import {
  listAdminEditorialEntries,
  type EditorialAdminFilters,
} from "@/lib/editorial-data";
import { getDatabaseHealth, hasDatabaseConfiguration } from "@/lib/mysql";
import styles from "../admin.module.scss";

export const instant = false;

const notices: Record<string, string> = {
  created: "Content created.",
  deleted: "Content deleted.",
  saved: "Changes saved.",
  updated: "Publishing status updated.",
  trashed: "Content moved to trash.",
  "bulk-publish": "Selected content published.",
  "bulk-unpublish": "Selected content unpublished.",
  "bulk-trash": "Selected content moved to trash.",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

export default async function EditorialLibraryPage({
  searchParams,
}: PageProps<"/admin/library">) {
  await requireAdmin();
  if (!hasDatabaseConfiguration()) {
    return (
      <main className={styles.content}>
        <p className={styles.eyebrow}>Database connection required</p>
        <h1>Finish local setup</h1>
        <p className={styles.subheading}>
          Configure the MYSQL_* values in .env.local, start MySQL with docker compose --env-file
          .env.local up -d, then run npm run db:setup.
        </p>
      </main>
    );
  }
  const database = await getDatabaseHealth();
  if (database.status !== "connected") {
    return (
      <main className={styles.content}>
        <p className={styles.eyebrow}>Editorial workspace unavailable</p>
        <h1>Database connection required</h1>
        <p className={styles.subheading}>
          {database.message}. Restore the database connection and reload this page; no content changes were made.
        </p>
      </main>
    );
  }
  const params = await searchParams;
  const rawNotice = params.notice;
  const notice = Array.isArray(rawNotice) ? rawNotice[0] : rawNotice;
  const query = singleParam(params.q).slice(0, 100);
  const rawType = singleParam(params.type);
  const rawStatus = singleParam(params.status);
  const rawImage = singleParam(params.image);
  const rawSort = singleParam(params.sort);
  const sort =
    rawSort === "title" || rawSort === "type" || rawSort === "status" || rawSort === "updated"
      ? rawSort
      : "updated";
  const order = singleParam(params.order) === "asc" ? "asc" : "desc";
  const type = rawType === "post" || rawType === "treatment" ? rawType : undefined;
  const status =
    rawStatus === "published" || rawStatus === "scheduled" || rawStatus === "draft"
      ? rawStatus
      : undefined;
  const image = rawImage === "missing" ? "missing" : undefined;
  const requestedPage = Number.parseInt(singleParam(params.page), 10);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, 10_000)
      : 1;
  const filters: EditorialAdminFilters = {
    query,
    type,
    status,
    image,
    page,
    pageSize: 25,
    sort,
    order,
  };
  const results = await listAdminEditorialEntries(filters);
  const totalPages = Math.max(1, Math.ceil(results.totalFiltered / filters.pageSize));
  const currentPage = Math.min(page, totalPages);
  const entries = currentPage === page
    ? results.entries
    : (await listAdminEditorialEntries({ ...filters, page: currentPage })).entries;
  const pageHref = (nextPage: number) => {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (type) search.set("type", type);
    if (status) search.set("status", status);
    if (image) search.set("image", image);
    search.set("sort", sort);
    search.set("order", order);
    search.set("page", String(nextPage));
    return `/admin/library?${search.toString()}#entry-list-heading`;
  };
  const sortHref = (column: NonNullable<EditorialAdminFilters["sort"]>) => {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (type) search.set("type", type);
    if (status) search.set("status", status);
    if (image) search.set("image", image);
    search.set("sort", column);
    search.set("order", sort === column && order === "asc" ? "desc" : "asc");
    return `/admin/library?${search.toString()}#entry-list-heading`;
  };
  const hasActiveFilters = Boolean(query || type || status || image);
  const treatmentManagement = type === "treatment";
  const blogManagement = type === "post";
  const createHref = treatmentManagement
    ? "/admin/content/new?type=treatment"
    : "/admin/content/new?type=post";

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <div className={styles.headingEyebrow}>
            {treatmentManagement
              ? "Treatment management"
              : blogManagement
                ? "Blog management"
                : "Content library"}
          </div>
          <h1>
            {treatmentManagement
              ? "Manage treatments"
              : blogManagement
                ? "Manage blog posts"
                : "All content"}
          </h1>
          <p className={styles.subheading}>
            {treatmentManagement
              ? "Create, update, and publish treatment pages separately from blog posts."
              : blogManagement
                ? "Create, update, and publish blog posts separately from treatment pages."
                : "Search, filter, and manage your blog posts and treatment pages."}
          </p>
        </div>
        <div className={styles.overviewActions}>
          {type ? (
            <Link className={styles.primaryButton} href={createHref}>
              <span aria-hidden="true">+</span>
              {treatmentManagement ? "Create treatment" : "Create blog post"}
            </Link>
          ) : (
            <>
              <Link className={styles.secondaryButton} href="/admin/content/new?type=post">
                + Blog post
              </Link>
              <Link className={styles.primaryButton} href="/admin/content/new?type=treatment">
                + Treatment
              </Link>
            </>
          )}
        </div>
      </header>

      {notice && notices[notice] ? <p className={styles.notice}>{notices[notice]}</p> : null}

      <section className={styles.panel} aria-labelledby="entry-list-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.panelEyebrow}>Library</p>
            <h2 id="entry-list-heading">
              {treatmentManagement ? "Treatments" : blogManagement ? "Blog posts" : "All content"}
            </h2>
          </div>
          <span className={styles.resultCount}>
            {results.totalFiltered} {results.totalFiltered === 1 ? "item" : "items"}
          </span>
        </div>
        <form className={styles.filters} method="get" action="/admin/library">
          <label className={styles.filterSearch}>
            <span className={styles.filterLabel}>Search library</span>
            <span className={styles.searchInputWrap}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4 4" /></svg>
              <input name="q" type="search" defaultValue={query} placeholder="Search by title or slug..." />
            </span>
          </label>
          {type ? (
            <input type="hidden" name="type" value={type} />
          ) : (
            <label className={styles.filterSelect}>
              <span className={styles.filterLabel}>Content type</span>
              <select name="type" defaultValue="">
                <option value="">All types</option>
                <option value="post">Blog posts</option>
                <option value="treatment">Treatments</option>
              </select>
            </label>
          )}
          <label className={styles.filterSelect}>
            <span className={styles.filterLabel}>Publishing status</span>
            <select name="status" defaultValue={status ?? ""}>
              <option value="">All statuses</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Drafts</option>
            </select>
          </label>
          <label className={styles.filterSelect}>
            <span className={styles.filterLabel}>Featured image</span>
            <select name="image" defaultValue={image ?? ""}>
              <option value="">All images</option>
              <option value="missing">Not selected</option>
            </select>
          </label>
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="order" value={order} />
          <button className={styles.secondaryButton} type="submit">Filter</button>
          {hasActiveFilters ? (
            <Link
              className={styles.clearFilters}
              href={type ? `/admin/library?type=${type}#entry-list-heading` : "/admin/library#entry-list-heading"}
            >
              Clear filters
            </Link>
          ) : null}
        </form>
        {entries.length ? (
          <>
            <BulkActions type={type} />
            <div className={styles.tableScroll}>
            <table className={styles.entryTable}>
              <thead>
                <tr>
                  <th scope="col"><span className={styles.srOnly}>Select</span></th>
                  <th scope="col"><Link href={sortHref("title")}>Content</Link></th>
                  <th scope="col"><Link href={sortHref("type")}>Type</Link></th>
                  <th scope="col"><Link href={sortHref("status")}>Status</Link></th>
                  <th scope="col"><Link href={sortHref("updated")}>Last updated</Link></th>
                  <th scope="col"><span className={styles.srOnly}>Actions</span></th>
                </tr>
              </thead>
              <tbody>
          {entries.map((entry) => (
            <tr key={entry.id ?? entry.slug}>
              <td>
                {entry.id ? (
                  <input
                    className={styles.rowCheckbox}
                    type="checkbox"
                    name="ids"
                    value={entry.id}
                    form="bulk-action-form"
                    aria-label={`Select ${entry.title}`}
                  />
                ) : null}
              </td>
              <td>
                <div className={styles.entryTitle}>{entry.title}</div>
                <div className={styles.entrySlug}>/{entry.slug}/</div>
              </td>
              <td>
                <span className={styles.entryType}>
                  <span className={styles.typeIcon} aria-hidden="true">
                    {entry.type === "post" ? "A" : "+"}
                  </span>
                  {entry.type === "post" ? "Article" : "Treatment"}
                </span>
              </td>
              <td>
                <span className={`${styles.badge} ${
                  entry.published === false
                    ? styles.badgeDraft
                    : entry.isScheduled
                      ? styles.badgeScheduled
                      : styles.badgePublished
                }`}>
                  <span className={styles.badgeDot} />
                  {entry.published === false
                    ? "Draft"
                    : entry.isScheduled
                      ? "Scheduled"
                      : "Published"}
                </span>
              </td>
              <td className={styles.updatedDate}>
                {formatDate(entry.updatedAt?.slice(0, 10) ?? entry.date)}
              </td>
              <td>
                {entry.id ? (
                  <div className={styles.rowActions}>
                    <Link href={`/admin/content/${entry.id}/edit`}>Edit</Link>
                    <details className={styles.moreActions}>
                      <summary aria-label={`More actions for ${entry.title}`}>···</summary>
                      <div className={styles.actionMenu}>
                        <Link href={`/admin/content/${entry.id}/history`}>Revision history</Link>
                        <form action={toggleEditorialEntryAction}>
                          <input type="hidden" name="id" value={entry.id} />
                          <input type="hidden" name="type" value={type ?? ""} />
                          <input
                            type="hidden"
                            name="published"
                            value={entry.published === false ? "true" : "false"}
                          />
                          <button type="submit">
                            {entry.published === false ? "Publish" : "Unpublish"}
                          </button>
                        </form>
                        <DeleteEntryForm id={entry.id} title={entry.title} type={type} />
                      </div>
                    </details>
                  </div>
                ) : (
                  <span className={styles.helpText}>Read-only</span>
                )}
              </td>
            </tr>
          ))}
              </tbody>
            </table>
          </div>
          </>
        ) : (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon} aria-hidden="true">
              <svg viewBox="0 0 48 48"><path d="M13 8h15l8 8v21H13a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z" /><path d="M28 8v9h8M18 25h13M18 30h9" /></svg>
            </span>
            <h3>{hasActiveFilters ? "No matching content" : "Your library is ready"}</h3>
            <p>
              {hasActiveFilters
                ? "Try a different search or clear the filters to see all your content."
                : results.totalEntries === 0
                  ? "Create your first article or treatment page, or restore your existing library with the one-time seed in your app environment."
                  : treatmentManagement
                    ? "There are no treatment pages in this view yet. Create a treatment to get started."
                    : blogManagement
                      ? "There are no blog posts in this view yet. Create a blog post to get started."
                      : "There are no items in this view yet. Create a new item to get started."}
            </p>
            <div className={styles.emptyActions}>
              {hasActiveFilters ? (
                <Link
                  className={styles.secondaryButton}
                  href={type ? `/admin/library?type=${type}#entry-list-heading` : "/admin/library#entry-list-heading"}
                >
                  Clear filters
                </Link>
              ) : null}
              <Link className={styles.primaryButton} href={createHref}>
                <span aria-hidden="true">+</span>
                {treatmentManagement
                  ? "Create your first treatment"
                  : blogManagement
                    ? "Create your first blog post"
                    : "Create your first blog post"}
              </Link>
            </div>
          </div>
        )}
        {results.totalFiltered > 0 ? (
          <nav className={styles.pagination} aria-label="Content pages">
            <span>
              Showing {(currentPage - 1) * filters.pageSize + 1}–
              {Math.min(currentPage * filters.pageSize, results.totalFiltered)} of {results.totalFiltered}
            </span>
            <div>
              {currentPage > 1 ? (
                <Link className={styles.secondaryButton} href={pageHref(currentPage - 1)}>Previous</Link>
              ) : null}
              {currentPage < totalPages ? (
                <Link className={styles.secondaryButton} href={pageHref(currentPage + 1)}>Next</Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </main>
  );
}

function singleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}
