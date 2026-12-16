import Image from "next/image";
import type { ReactNode } from "react";
import type { EditorialContentNode } from "@/lib/editorial-content";

function renderNode(node: EditorialContentNode, key: number): ReactNode {
  if (node.type === "text") {
    return node.text;
  }

  const children = node.children.map((child, index) => renderNode(child, index));
  const attributes = node.attributes;

  switch (node.tag) {
    case "a":
      return (
        <a
          key={key}
          href={attributes.href}
          target={attributes.target}
          rel={attributes.rel}
        >
          {children}
        </a>
      );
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
      return <h2 key={key}>{children}</h2>;
    case "h3":
      return <h3 key={key}>{children}</h3>;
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
    case "p":
      return <p key={key}>{children}</p>;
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
}: {
  nodes: EditorialContentNode[];
}) {
  return (
    <div className="editorial-content">
      {nodes.map((node, index) => renderNode(node, index))}
    </div>
  );
}
