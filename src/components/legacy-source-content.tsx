import {
  EditorialContent,
  getEditorialHeadings,
} from "@/components/editorial-content";
import type { EditorialContentNode } from "@/lib/editorial-content";
import { getSitePageBySlug } from "@/lib/editorial-content";
import { stripFullStopsFromHeading } from "@/lib/heading-text";

function withoutImages(nodes: EditorialContentNode[]): EditorialContentNode[] {
  const filtered: EditorialContentNode[] = [];
  for (const node of nodes) {
    if (node.type === "text") {
      filtered.push(node);
      continue;
    }
    if (node.tag === "img") {
      continue;
    }
    const children = withoutImages(node.children);
    if (!children.length && node.tag !== "br" && node.tag !== "hr") {
      continue;
    }
    filtered.push({ ...node, children });
  }
  return filtered;
}

export function LegacySourceContent({
  slug,
  omitImages = false,
  collapsible = false,
}: {
  slug: string;
  omitImages?: boolean;
  collapsible?: boolean;
}) {
  const page = getSitePageBySlug(slug);
  if (!page) {
    throw new Error(`Missing imported source page "${slug}".`);
  }
  const nodes = omitImages ? withoutImages(page.content) : page.content;
  const editorialHeadings = getEditorialHeadings(nodes);

  if (!nodes.length) {
    return null;
  }

  return (
    <section
      className={`legacy-source-content${collapsible ? " legacy-source-content-collapsible" : ""}`}
      aria-labelledby={`legacy-source-title-${slug}`}
    >
      <div className="container">
        {collapsible ? (
          <details>
            <summary>
              <span className="section-eyebrow">
                <span /> Original site content <span />
              </span>
              <h2 id={`legacy-source-title-${slug}`}>
                Read more from the original {stripFullStopsFromHeading(page.title)}
              </h2>
              <span className="legacy-source-toggle" aria-hidden="true">+</span>
            </summary>
            <article className="editorial-article">
              <EditorialContent nodes={nodes} headingIds={editorialHeadings.ids} />
            </article>
          </details>
        ) : (
          <>
            <p className="section-eyebrow">
              <span /> Further information <span />
            </p>
            <h2 id={`legacy-source-title-${slug}`}>
              {stripFullStopsFromHeading(page.title)}
            </h2>
            <article className="editorial-article">
              <EditorialContent nodes={nodes} headingIds={editorialHeadings.ids} />
            </article>
          </>
        )}
      </div>
    </section>
  );
}
