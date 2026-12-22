import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { listAdminAuditLog, listAdminEditorialEntries } from "@/lib/editorial-data";
import { getDatabaseHealth, hasDatabaseConfiguration } from "@/lib/mysql";
import styles from "./admin.module.scss";

export const instant = false;

const activityDateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export default async function AdminDashboardPage() {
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

  const [results, recentActivity] = await Promise.all([
    listAdminEditorialEntries({
      page: 1,
      pageSize: 1,
      sort: "updated",
      order: "desc",
    }),
    listAdminAuditLog(5),
  ]);
  const totalEntries = results.totalEntries;
  const publishingRate = totalEntries
    ? Math.round((results.totalPublished / totalEntries) * 100)
    : 0;
  const blogShare = totalEntries ? (results.totalPosts / totalEntries) * 100 : 0;
  const treatmentShare = totalEntries ? (results.totalTreatments / totalEntries) * 100 : 0;
  const chartWidth = (count: number) =>
    totalEntries ? `${(count / totalEntries) * 100}%` : "0%";

  return (
    <main className={styles.content}>
      <header className={`${styles.pageHeading} ${styles.overviewHeading}`}>
        <div>
          <div className={styles.headingEyebrow}>
            <span className={styles.liveIndicator} />
            Editorial workspace
          </div>
          <h1>Your content, in control</h1>
          <p className={styles.subheading}>
            A clear view of your blog posts, treatments, and publishing pipeline.
          </p>
        </div>
        <div className={styles.overviewActions}>
          <Link className={styles.secondaryButton} href="/admin/library">
            Browse library
          </Link>
          <Link className={styles.primaryButton} href="/admin/content/new?type=post">
            <span aria-hidden="true">+</span>
            Create blog post
          </Link>
          <Link className={styles.primaryButton} href="/admin/content/new?type=treatment">
            <span aria-hidden="true">+</span>
            Create treatment
          </Link>
        </div>
      </header>

      <section
        className={`${styles.stats} ${styles.overviewStats}`}
        aria-label="Editorial content totals"
      >
        <article className={`${styles.statCard} ${styles.statCardIndigo}`}>
          <span className={styles.statIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 4.75h9l5 5v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" /><path d="M14 4.75v5h5M8 14h8M8 17h5" /></svg>
          </span>
          <span className={styles.statLabel}>Total content</span>
          <strong className={styles.statValue}>{results.totalEntries}</strong>
          <span className={styles.statFootnote}>Posts and treatment pages</span>
        </article>
        <article className={`${styles.statCard} ${styles.statCardBlue}`}>
          <span className={styles.statIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 4.75h9l5 5v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" /><path d="M14 4.75v5h5M8 14h8M8 17h5" /></svg>
          </span>
          <span className={styles.statLabel}>Blog posts</span>
          <strong className={styles.statValue}>{results.totalPosts}</strong>
          <span className={styles.statFootnote}>Insights and education</span>
        </article>
        <article className={`${styles.statCard} ${styles.statCardTeal}`}>
          <span className={styles.statIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18" /></svg>
          </span>
          <span className={styles.statLabel}>Treatments</span>
          <strong className={styles.statValue}>{results.totalTreatments}</strong>
          <span className={styles.statFootnote}>Care and treatment pages</span>
        </article>
        <article className={`${styles.statCard} ${styles.statCardAmber}`}>
          <span className={styles.statIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" /><path d="M4.5 4.5V9H9M12 8v4l2.5 1.5" /></svg>
          </span>
          <span className={styles.statLabel}>Publishing queue</span>
          <strong className={styles.statValue}>
            {results.totalDrafts + results.totalScheduled}
          </strong>
          <span className={styles.statFootnote}>
            {results.totalDrafts} drafts · {results.totalScheduled} scheduled
          </span>
        </article>
      </section>

      <div className={styles.overviewChartGrid}>
        <section className={styles.overviewPanel} aria-labelledby="publishing-pipeline-title">
          <header className={styles.overviewPanelHeading}>
            <div>
              <p className={styles.overviewEyebrow}>Publishing</p>
              <h2 id="publishing-pipeline-title">Publishing pipeline</h2>
            </div>
            <strong className={styles.overviewRate}>{publishingRate}% live</strong>
          </header>
          <div
            className={styles.overviewStackedBar}
            role="img"
            aria-label={`${results.totalPublished} published, ${results.totalDrafts} drafts, and ${results.totalScheduled} scheduled`}
          >
            <span
              className={styles.pipelinePublished}
              style={{ width: chartWidth(results.totalPublished) }}
            />
            <span
              className={styles.pipelineDraft}
              style={{ width: chartWidth(results.totalDrafts) }}
            />
            <span
              className={styles.pipelineScheduled}
              style={{ width: chartWidth(results.totalScheduled) }}
            />
          </div>
          <div className={styles.overviewLegend}>
            <Link href="/admin/library?status=published">
              <span className={`${styles.overviewLegendDot} ${styles.pipelinePublished}`} />
              Published <strong>{results.totalPublished}</strong>
            </Link>
            <Link href="/admin/library?status=draft">
              <span className={`${styles.overviewLegendDot} ${styles.pipelineDraft}`} />
              Drafts <strong>{results.totalDrafts}</strong>
            </Link>
            <Link href="/admin/library?status=scheduled">
              <span className={`${styles.overviewLegendDot} ${styles.pipelineScheduled}`} />
              Scheduled <strong>{results.totalScheduled}</strong>
            </Link>
          </div>
        </section>

        <section className={styles.overviewPanel} aria-labelledby="content-mix-title">
          <header className={styles.overviewPanelHeading}>
            <div>
              <p className={styles.overviewEyebrow}>Library</p>
              <h2 id="content-mix-title">Content mix</h2>
            </div>
            <Link className={styles.overviewPanelLink} href="/admin/library">
              View library <span aria-hidden="true">→</span>
            </Link>
          </header>
          <div
            className={styles.overviewStackedBar}
            role="img"
            aria-label={`${results.totalPosts} blog posts and ${results.totalTreatments} treatment pages`}
          >
            <span
              className={styles.mixPosts}
              style={{ width: `${blogShare}%` }}
            />
            <span
              className={styles.mixTreatments}
              style={{ width: `${treatmentShare}%` }}
            />
          </div>
          <div className={styles.overviewLegend}>
            <Link href="/admin/library?type=post">
              <span className={`${styles.overviewLegendDot} ${styles.mixPosts}`} />
              Blog posts <strong>{results.totalPosts}</strong>
            </Link>
            <Link href="/admin/library?type=treatment">
              <span className={`${styles.overviewLegendDot} ${styles.mixTreatments}`} />
              Treatments <strong>{results.totalTreatments}</strong>
            </Link>
          </div>
        </section>
      </div>

      <div className={styles.overviewLowerGrid}>
        <section className={styles.overviewPanel} aria-labelledby="needs-attention-title">
          <header className={styles.overviewPanelHeading}>
            <div>
              <p className={styles.overviewEyebrow}>Next steps</p>
              <h2 id="needs-attention-title">Needs attention</h2>
            </div>
          </header>
          <div className={styles.attentionList}>
            <Link className={styles.attentionItem} href="/admin/library?status=draft">
              <span className={`${styles.overviewLegendDot} ${styles.pipelineDraft}`} />
              <span>Drafts to review</span>
              <strong>{results.totalDrafts}</strong>
              <span className={styles.attentionArrow} aria-hidden="true">→</span>
            </Link>
            <Link className={styles.attentionItem} href="/admin/library?status=scheduled">
              <span className={`${styles.overviewLegendDot} ${styles.pipelineScheduled}`} />
              <span>Scheduled to publish</span>
              <strong>{results.totalScheduled}</strong>
              <span className={styles.attentionArrow} aria-hidden="true">→</span>
            </Link>
            <Link className={styles.attentionItem} href="/admin/library?image=missing">
              <span className={`${styles.overviewLegendDot} ${styles.mixPosts}`} />
              <span>No selected featured image</span>
              <strong>{results.totalMissingFeaturedImages}</strong>
              <span className={styles.attentionArrow} aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section className={styles.overviewPanel} aria-labelledby="recent-activity-title">
          <header className={styles.overviewPanelHeading}>
            <div>
              <p className={styles.overviewEyebrow}>Workspace</p>
              <h2 id="recent-activity-title">Recent activity</h2>
            </div>
            <Link className={styles.overviewPanelLink} href="/admin/activity">
              Activity log <span aria-hidden="true">→</span>
            </Link>
          </header>
          {recentActivity.length ? (
            <ol className={styles.activityList}>
              {recentActivity.map((event) => (
                <li className={styles.activityItem} key={event.id}>
                  <span className={styles.activityMarker} aria-hidden="true" />
                  <div>
                    <strong>{event.action.replaceAll("_", " ").toLowerCase()}</strong>
                    <span>
                      {event.entityType.replaceAll("_", " ").toLowerCase()} · {event.actorEmail}
                    </span>
                  </div>
                  <time dateTime={event.createdAt}>
                    {activityDateFormatter.format(new Date(event.createdAt))}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.overviewEmpty}>Workspace activity will appear here.</p>
          )}
        </section>
      </div>
    </main>
  );
}
