import Image from "next/image";
import type { ReactNode } from "react";
import type { EditorialContentNode } from "@/lib/editorial-content";
import {
  toSentenceCaseHeading,
  toSentenceCaseHeadingFragment,
} from "@/lib/heading-text";
import { YouTubeVideoPreview } from "@/components/youtube-video-preview";

export type EditorialHeading = {
  id: string;
  title: string;
  level: 2 | 3;
};

function getTextContent(node: EditorialContentNode): string {
  if (node.type === "text") {
    return node.text;
  }
  return node.children.map(getTextContent).join("");
}

function createHeadingId(title: string, count: number) {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const base = slug || "section";
  return count === 1 ? base : `${base}-${count}`;
}

function normalizeInternalHref(href?: string) {
  if (!href?.startsWith("/") || href.startsWith("//")) {
    return href;
  }
  const url = new URL(href, "https://www.drpranjal.com");
  if (url.pathname !== "/") {
    url.pathname = url.pathname.replace(/\/+$/, "");
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

function getYouTubeVideoId(href?: string) {
  if (!href) {
    return null;
  }

  const watchUrl = /^https?:\/\/(?:www\.)?youtube\.com\/watch\?([^#]+)/i.exec(href);
  const shortUrl = /^https?:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?:[?&#]|$)/i.exec(href);
  const embedUrl =
    /^https?:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})(?:[?&#]|$)/i.exec(
      href,
    );
  const videoId =
    (watchUrl ? new URLSearchParams(watchUrl[1]).get("v") : null) ??
    shortUrl?.[1] ??
    embedUrl?.[1] ??
    null;

  return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : null;
}

function getYouTubeVideoLinkId(node: EditorialContentNode) {
  if (node.type !== "element" || node.tag !== "a") {
    return null;
  }

  const videoId = getYouTubeVideoId(node.attributes.href);
  return videoId &&
    getTextContent(node).trim().toLowerCase() ===
      "watch the embedded video on youtube"
    ? videoId
    : null;
}

export function getEditorialHeadings(
  nodes: EditorialContentNode[],
  normalizeHeadingCase = false,
) {
  const headings: EditorialHeading[] = [];
  const ids = new Map<EditorialContentNode, string>();
  const counts = new Map<string, number>();

  function visit(children: EditorialContentNode[]) {
    for (const node of children) {
      if (node.type !== "element") {
        continue;
      }

      if (node.tag === "h2" || node.tag === "h3") {
        const sourceTitle = getTextContent(node).replace(/\./g, "").replace(/\s+/g, " ").trim();
        if (sourceTitle) {
          const base = createHeadingId(sourceTitle, 1);
          const count = (counts.get(base) ?? 0) + 1;
          counts.set(base, count);
          const id = createHeadingId(sourceTitle, count);
          ids.set(node, id);
          headings.push({
            id,
            title: normalizeHeadingCase
              ? toSentenceCaseHeading(sourceTitle)
              : sourceTitle,
            level: node.tag === "h2" ? 2 : 3,
          });
        }
      }

      visit(node.children);
    }
  }

  visit(nodes);
  return { headings, ids };
}

function renderNode(
  node: EditorialContentNode,
  key: number,
  headingIds: Map<EditorialContentNode, string>,
  isHeading = false,
  headingCaseState?: { hasWord: boolean },
  normalizeHeadingCase = false,
): ReactNode {
  if (node.type === "text") {
    const text = isHeading ? node.text.replace(/\./g, "") : node.text;
    return headingCaseState
      ? toSentenceCaseHeadingFragment(text, headingCaseState)
      : text;
  }

  const isHeadingElement = /^h[2-5]$/.test(node.tag);
  const childIsHeading = isHeading || isHeadingElement;
  const childHeadingCaseState =
    normalizeHeadingCase && isHeadingElement
      ? { hasWord: false }
      : headingCaseState;
  const children = node.children.map((child, index) =>
    renderNode(
      child,
      index,
      headingIds,
      childIsHeading,
      childHeadingCaseState,
      normalizeHeadingCase,
    ),
  );
  const attributes = node.attributes;

  switch (node.tag) {
    case "a": {
      const videoId = getYouTubeVideoLinkId(node);
      if (videoId) {
        return (
          <YouTubeVideoPreview
            key={key}
            videoId={videoId}
            title="Video from this article"
          />
        );
      }

      return (
        <a
          key={key}
          href={normalizeInternalHref(attributes.href)}
          target={attributes.target}
          rel={attributes.rel}
        >
          {children}
        </a>
      );
    }
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "br":
      return <br key={key} />;
    case "caption":
      return <caption key={key}>{children}</caption>;
    case "em":
      return <em key={key}>{children}</em>;
    case "figure":
      return <figure className="editorial-figure" key={key}>{children}</figure>;
    case "figcaption":
      return <figcaption key={key}>{children}</figcaption>;
    case "h2":
      return <h2 id={headingIds.get(node)} key={key}>{children}</h2>;
    case "h3":
      return <h3 id={headingIds.get(node)} key={key}>{children}</h3>;
    case "h4":
      return <h4 key={key}>{children}</h4>;
    case "h5":
      return <h5 key={key}>{children}</h5>;
    case "hr":
      return <hr key={key} />;
    case "img": {
      const src = attributes.src;
      const width = Number(attributes.width);
      const height = Number(attributes.height);
      if (!src || !Number.isInteger(width) || !Number.isInteger(height)) {
        throw new Error("Imported article image is missing its local path or dimensions");
      }
      return (
        <Image
          key={key}
          src={src}
          alt={attributes.alt ?? ""}
          width={width}
          height={height}
          sizes="(max-width: 760px) calc(100vw - 32px), min(900px, 100vw - 64px)"
          className="editorial-inline-image"
        />
      );
    }
    case "li":
      return <li key={key}>{children}</li>;
    case "ol":
      return (
        <ol key={key} start={attributes.start ? Number(attributes.start) : undefined}>
          {children}
        </ol>
      );
    case "p": {
      const videoId =
        node.children.length === 1
          ? getYouTubeVideoLinkId(node.children[0])
          : null;
      if (videoId) {
        return (
          <YouTubeVideoPreview
            key={key}
            videoId={videoId}
            title="Video from this article"
          />
        );
      }
      return <p key={key}>{children}</p>;
    }
    case "s":
      return <s key={key}>{children}</s>;
    case "strong":
      return <strong key={key}>{children}</strong>;
    case "table":
      return <div className="editorial-table-wrap" key={key}><table>{children}</table></div>;
    case "tbody":
      return <tbody key={key}>{children}</tbody>;
    case "td":
      return (
        <td
          key={key}
          colSpan={attributes.colspan ? Number(attributes.colspan) : undefined}
          rowSpan={attributes.rowspan ? Number(attributes.rowspan) : undefined}
        >
          {children}
        </td>
      );
    case "tfoot":
      return <tfoot key={key}>{children}</tfoot>;
    case "th":
      return (
        <th
          key={key}
          colSpan={attributes.colspan ? Number(attributes.colspan) : undefined}
          rowSpan={attributes.rowspan ? Number(attributes.rowspan) : undefined}
        >
          {children}
        </th>
      );
    case "thead":
      return <thead key={key}>{children}</thead>;
    case "tr":
      return <tr key={key}>{children}</tr>;
    case "u":
      return <u key={key}>{children}</u>;
    case "ul":
      return <ul key={key}>{children}</ul>;
    case "b":
      return <b key={key}>{children}</b>;
    case "i":
      return <i key={key}>{children}</i>;
  }
}

export function EditorialContent({
  nodes,
  headingIds,
  normalizeHeadingCase = false,
}: {
  nodes: EditorialContentNode[];
  headingIds: Map<EditorialContentNode, string>;
  normalizeHeadingCase?: boolean;
}) {
  return (
    <div className="editorial-content">
      {nodes.map((node, index) =>
        renderNode(
          node,
          index,
          headingIds,
          false,
          undefined,
          normalizeHeadingCase,
        ),
      )}
    </div>
  );
}
