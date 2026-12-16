import type { EditorialContentNode, EditorialTag } from "@/lib/editorial-content";

const allowedTags = new Set<EditorialTag>([
  "a", "b", "blockquote", "br", "caption", "em", "figure", "figcaption",
  "h2", "h3", "h4", "h5", "hr", "i", "img", "li", "ol", "p", "s",
  "strong", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "u", "ul",
]);

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function allowedHref(value: string) {
  const href = value.trim();
  return (
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    (href.startsWith("/") && !href.startsWith("//")) ||
    href.startsWith("#")
  );
}

function renderAttributes(node: Extract<EditorialContentNode, { type: "element" }>) {
  const attributes: string[] = [];
  if (node.tag === "a" && node.attributes.href && allowedHref(node.attributes.href)) {
    attributes.push(`href="${escapeHtml(node.attributes.href)}"`);
    if (node.attributes.target === "_blank") {
      attributes.push('target="_blank"', 'rel="noopener noreferrer"');
    }
  }
  if (node.tag === "img") {
    for (const name of ["src", "alt", "width", "height"] as const) {
      const value = node.attributes[name];
      if (value) attributes.push(`${name}="${escapeHtml(value)}"`);
    }
  }
  if (node.tag === "ol" && /^\d+$/.test(node.attributes.start ?? "")) {
    attributes.push(`start="${node.attributes.start}"`);
  }
  if (node.tag === "td" || node.tag === "th") {
    for (const name of ["colspan", "rowspan"] as const) {
      const value = node.attributes[name];
      if (/^[1-9]\d{0,2}$/.test(value ?? "")) {
        attributes.push(`${name}="${value}"`);
      }
    }
  }
  return attributes.length ? ` ${attributes.join(" ")}` : "";
}

export function editorialNodesToHtml(nodes: EditorialContentNode[]): string {
  return nodes.map((node) => {
    if (node.type === "text") {
      return escapeHtml(node.text);
    }
    const tag = allowedTags.has(node.tag) ? node.tag : "p";
    const attributes = renderAttributes(node);
    const content = editorialNodesToHtml(node.children);
    return ["br", "hr", "img"].includes(tag)
      ? `<${tag}${attributes}>`
      : `<${tag}${attributes}>${content}</${tag}>`;
  }).join("");
}

function safeImageSource(value: string) {
  return (
    value.startsWith("/images/site-content/") ||
    /^\/api\/editorial-media\/[0-9a-f-]{36}$/i.test(value)
  ) && !value.includes("\\") && !value.includes("?") && !value.includes("#");
}

function readNode(node: Node): EditorialContentNode[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    return text ? [{ type: "text", text }] : [];
  }
  if (!(node instanceof HTMLElement)) {
    return [];
  }
  const rawTag = node.tagName.toLowerCase();
  const tag = (rawTag === "div" ? "p" : rawTag) as EditorialTag;
  if (!allowedTags.has(tag)) {
    return Array.from(node.childNodes).flatMap(readNode);
  }

  const attributes: Record<string, string> = {};
  if (tag === "a") {
    const href = node.getAttribute("href") ?? "";
    if (allowedHref(href)) {
      attributes.href = href.trim();
      if (node.getAttribute("target") === "_blank") {
        attributes.target = "_blank";
        attributes.rel = "noopener noreferrer";
      }
    }
  } else if (tag === "img") {
    const src = node.getAttribute("src") ?? "";
    const width = Number(node.getAttribute("width"));
    const height = Number(node.getAttribute("height"));
    if (
      !safeImageSource(src) ||
      !Number.isInteger(width) || width < 1 ||
      !Number.isInteger(height) || height < 1
    ) {
      return [];
    }
    attributes.src = src;
    attributes.alt = node.getAttribute("alt") ?? "";
    attributes.width = String(width);
    attributes.height = String(height);
  } else if (tag === "ol") {
    const start = node.getAttribute("start");
    if (start && /^\d+$/.test(start)) attributes.start = start;
  } else if (tag === "td" || tag === "th") {
    for (const name of ["colspan", "rowspan"]) {
      const value = node.getAttribute(name);
      if (value && /^[1-9]\d{0,2}$/.test(value)) attributes[name] = value;
    }
  }

  return [{
    type: "element",
    tag,
    attributes,
    children: Array.from(node.childNodes).flatMap(readNode),
  }];
}

export function editorialHtmlToNodes(html: string): EditorialContentNode[] {
  const document = new DOMParser().parseFromString(html, "text/html");
  return Array.from(document.body.childNodes).flatMap(readNode);
}
