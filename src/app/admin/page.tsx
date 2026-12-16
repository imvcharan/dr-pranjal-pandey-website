import Link from "next/link";
import {
  toggleEditorialEntryAction,
} from "@/app/admin/actions";
import { DeleteEntryForm } from "@/app/admin/delete-entry-form";
import { requireSuperadmin } from "@/lib/admin-auth";
import {
  listAdminEditorialEntries,
  type EditorialAdminFilters,
} from "@/lib/editorial-data";
import { hasDatabaseConfiguration } from "@/lib/mysql";
import styles from "./admin.module.scss";

export const instant = false;

const notices: Record<string, string> = {
  created: "Content created.",
  deleted: "Content deleted.",
  saved: "Changes saved.",
  updated: "Publishing status updated.",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

export default async function AdminDashboardPage({
  searchParams,
}: PageProps<"/admin">) {
  await requireSuperadmin();
  if (!hasDatabaseConfiguration()) {
    return (
      <main className={styles.content}>
        <p className={styles.eyebrow}>Database connection required</p>
        <h1>Finish local setup</h1>
        <p className={styles.subheading}>
          Configure DATABASE_URL in .env.local, start MySQL with docker compose --env-file
          .env.local up -d, then run npm run db:setup.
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
  const type = rawType === "post" || rawType === "treatment" ? rawType : undefined;
  const status =
    rawStatus === "published" || rawStatus === "scheduled" || rawStatus === "draft"
      ? rawStatus
      : undefined;
  const requestedPage = Number.parseInt(singleParam(params.page), 10);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, 10_000)
      : 1;
  const filters: EditorialAdminFilters = { query, type, status, page, pageSize: 25 };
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
    search.set("page", String(nextPage));
    return `/admin?${search.toString()}#entry-list-heading`;
  };

  return (
    <main className={styles.content}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Editorial workspace</p>
          <h1>Content overview</h1>
          <p className={styles.subheading}>Manage the public articles and treatment guides.</p>
        </div>
        <Link className={styles.primaryButton} href="/admin/content/new">+ New content</Link>
      </header>

      {notice && notices[notice] ? <p className={styles.notice}>{notices[notice]}</p> : null}

      <section className={styles.stats} aria-label="Editorial content totals">
        <article className={styles.statCard}>
          <span className={styles.statLabel}>Total entries</span>
          <strong className={styles.statValue}>{results.totalEntries}</strong>
        </article>
        <article className={styles.statCard}>
          <span className={styles.statLabel}>Articles</span>
          <strong className={styles.statValue}>{results.totalPosts}</strong>
        </article>
        <article className={styles.statCard}>
          <span className={styles.statLabel}>Treatment guides</span>
          <strong className={styles.statValue}>{results.totalTreatments}</strong>
        </article>
      </section>

      <section className={styles.panel} aria-labelledby="entry-list-heading">
        <div className={styles.panelHeading}>
          <h2 id="entry-list-heading">All editorial content</h2>
          <span>
            {results.totalPublished} published · {results.totalScheduled} scheduled ·{" "}
            {results.totalDrafts} drafts
          </span>
        </div>
        <form className={styles.filters} method="get" action="/admin">
          <label className={styles.filterSearch}>
            Search articles and guides
            <input name="q" type="search" defaultValue={query} placeholder="Search title or slug" />
          </label>
          <label className={styles.filterSelect}>
            Type
            <select name="type" defaultValue={type ?? ""}>
              <option value="">All types</option>
              <option value="post">Articles</option>
              <option value="treatment">Treatment guides</option>
            </select>
          </label>
          <label className={styles.filterSelect}>
            Status
            <select name="status" defaultValue={status ?? ""}>
              <option value="">All statuses</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Drafts</option>
            </select>
          </label>
          <button className={styles.secondaryButton} type="submit">Apply filters</button>
          <Link className={styles.clearFilters} href="/admin#entry-list-heading">Clear</Link>
        </form>
        <div className={styles.entryList}>
          {entries.map((entry) => (
            <article className={styles.entryRow} key={entry.id ?? entry.slug}>
              <div>
                <span className={styles.entryTitle}>{entry.title}</span>
                <span className={styles.entrySlug}>/{entry.slug}/ · {formatDate(entry.date)}</span>
              </div>
              <span className={styles.entryType}>
                {entry.type === "post" ? "Article" : "Treatment"}
              </span>
              <span className={`${styles.badge} ${
                entry.published === false || entry.isScheduled
                  ? styles.badgeDraft
                  : ""
              }`}>
                {entry.published === false
                  ? "Draft"
                  : entry.isScheduled
                    ? "Scheduled"
                    : "Published"}
              </span>
              {entry.id ? (
                <div className={styles.rowActions}>
                  <Link href={`/admin/content/${entry.id}/edit`}>Edit</Link>
                  <form action={toggleEditorialEntryAction}>
                    <input type="hidden" name="id" value={entry.id} />
                    <input
                      type="hidden"
                      name="published"
                      value={entry.published === false ? "true" : "false"}
                    />
                    <button type="submit">
                      {entry.published === false ? "Publish" : "Unpublish"}
                    </button>
                  </form>
                  <DeleteEntryForm id={entry.id} title={entry.title} />
                </div>
              ) : (
                <div className={styles.rowActions}>
                  <span className={styles.helpText}>Seed database to edit</span>
                </div>
              )}
            </article>
          ))}
          {entries.length === 0 ? (
            <p className={styles.subheading} style={{ padding: "18px 20px" }}>
              No matching content. Change or clear your filters.
            </p>
          ) : null}
        </div>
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
