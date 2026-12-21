import importedContent from "@/data/wordpress-content.json";

export interface EditorialImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface EditorialSeoFields {
  seoTitle?: string;
  metaDescription?: string;
  canonicalPath?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogLocale?: string;
  ogSiteName?: string;
  ogType?: "article" | "website";
  ogImage?: EditorialImage | null;
  twitterCard?: "summary" | "summary_large_image";
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  robotsMaxImagePreview?: "none" | "standard" | "large";
  robotsMaxSnippet?: number;
  robotsMaxVideoPreview?: number;
  publishedAtUtc?: string;
  updatedAt?: string;
}

export type EditorialTag =
  | "a"
  | "b"
  | "blockquote"
  | "br"
  | "caption"
  | "em"
  | "figure"
  | "figcaption"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "hr"
  | "i"
  | "img"
  | "li"
  | "ol"
  | "p"
  | "s"
  | "strong"
  | "table"
  | "tbody"
  | "td"
  | "tfoot"
  | "th"
  | "thead"
  | "tr"
  | "u"
  | "ul";

export type EditorialContentNode =
  | { type: "text"; text: string }
  | {
      type: "element";
      tag: EditorialTag;
      attributes: Record<string, string>;
      children: EditorialContentNode[];
    };

export const treatmentSectionKeys = [
  "treatment-overview",
  "what-is",
  "why-needed",
  "symptoms",
  "causes-risk-factors",
  "who-needs",
  "types",
  "how-it-works",
  "procedure",
  "benefits",
  "technology",
  "preparation",
  "recovery",
  "results",
  "risks",
] as const;

export type TreatmentSectionKey = (typeof treatmentSectionKeys)[number];
export type TreatmentSection = {
  key: TreatmentSectionKey;
  content: EditorialContentNode[];
};

interface EditorialEntryBase extends EditorialSeoFields {
  id?: string;
  slug: string;
  title: string;
  focusKeyword?: string;
  date: string;
  excerpt: string;
  publicationTimezone?: string;
  featuredImage: EditorialImage | null;
  content: EditorialContentNode[];
  published?: boolean;
}

export interface BlogPost extends EditorialEntryBase {
  type: "post";
  category: string;
}

export interface TreatmentEntry extends EditorialEntryBase {
  type: "treatment";
  treatmentSections?: TreatmentSection[] | null;
}

export type ImportedSitePage = EditorialEntryBase;

export type EditorialEntry = BlogPost | TreatmentEntry;

const editorialTags: Record<EditorialTag, true> = {
  a: true,
  b: true,
  blockquote: true,
  br: true,
  caption: true,
  em: true,
  figure: true,
  figcaption: true,
  h2: true,
  h3: true,
  h4: true,
  h5: true,
  hr: true,
  i: true,
  img: true,
  li: true,
  ol: true,
  p: true,
  s: true,
  strong: true,
  table: true,
  tbody: true,
  td: true,
  tfoot: true,
  th: true,
  thead: true,
  tr: true,
  u: true,
  ul: true,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`Invalid imported content at ${path}: expected an object`);
  }
  return value;
}

function requireString(value: unknown, path: string): string {
  if (typeof value !== "string") {
    throw new Error(`Invalid imported content at ${path}: expected text`);
  }
  return value;
}

function requireArray(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid imported content at ${path}: expected a list`);
  }
  return value;
}

function parseEditorialSeoFields(
  entry: Record<string, unknown>,
  path: string,
): EditorialSeoFields {
  const fields: EditorialSeoFields = {};
  const stringFields = [
    "seoTitle",
    "metaDescription",
    "ogTitle",
    "ogDescription",
    "ogLocale",
    "ogSiteName",
    "publishedAtUtc",
    "updatedAt",
  ] as const;
  for (const key of stringFields) {
    const value = entry[key];
    if (typeof value === "string") {
      fields[key] = value;
    }
  }

  const canonicalPath = entry.canonicalPath;
  if (
    typeof canonicalPath === "string" &&
    (!canonicalPath.startsWith("/") || canonicalPath.startsWith("//"))
  ) {
    throw new Error(
      `Invalid imported content at ${path}.canonicalPath: expected a local path`,
    );
  }
  if (typeof canonicalPath === "string") {
    fields.canonicalPath = canonicalPath;
  }
  if (entry.ogType === "article" || entry.ogType === "website") {
    fields.ogType = entry.ogType;
  }
  if (entry.twitterCard === "summary" || entry.twitterCard === "summary_large_image") {
    fields.twitterCard = entry.twitterCard;
  }
  if (typeof entry.robotsIndex === "boolean") {
    fields.robotsIndex = entry.robotsIndex;
  }
  if (typeof entry.robotsFollow === "boolean") {
    fields.robotsFollow = entry.robotsFollow;
  }
  if (
    entry.robotsMaxImagePreview === "none" ||
    entry.robotsMaxImagePreview === "standard" ||
    entry.robotsMaxImagePreview === "large"
  ) {
    fields.robotsMaxImagePreview = entry.robotsMaxImagePreview;
  }
  if (typeof entry.robotsMaxSnippet === "number") {
    fields.robotsMaxSnippet = entry.robotsMaxSnippet;
  }
  if (typeof entry.robotsMaxVideoPreview === "number") {
    fields.robotsMaxVideoPreview = entry.robotsMaxVideoPreview;
  }
  if (entry.ogImage !== undefined) {
    fields.ogImage = parseEditorialImage(entry.ogImage, `${path}.ogImage`);
  }
  return fields;
}

function isEditorialTag(value: string): value is EditorialTag {
  return Object.prototype.hasOwnProperty.call(editorialTags, value);
}

function parseDimension(value: unknown, path: string): number {
  const dimension = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(dimension) || dimension <= 0) {
    throw new Error(`Invalid imported content at ${path}: invalid image dimension`);
  }
  return dimension;
}

export function parseEditorialImage(value: unknown, path = "image"): EditorialImage | null {
  if (value === null) {
    return null;
  }

  const image = requireRecord(value, path);
  const src = requireString(image.src, `${path}.src`);
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(src);
  } catch (error) {
    throw new Error(`Invalid imported content at ${path}.src: malformed image path`, {
      cause: error,
    });
  }
  if (
    (!src.startsWith("/images/site-content/") &&
      !/^\/api\/editorial-media\/[0-9a-f-]{36}$/i.test(src)) ||
    src.includes("\\") ||
    src.includes("?") ||
    src.includes("#") ||
    decodedPath.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    throw new Error(`Invalid imported content at ${path}.src: image is not local`);
  }

  return {
    src,
    alt: requireString(image.alt, `${path}.alt`),
    width: parseDimension(image.width, `${path}.width`),
    height: parseDimension(image.height, `${path}.height`),
  };
}

export function parseEditorialContentNode(
  value: unknown,
  path = "content",
): EditorialContentNode {
  const node = requireRecord(value, path);
  if (node.type === "text") {
    return {
      type: "text",
      text: requireString(node.text, `${path}.text`),
    };
  }

  if (node.type !== "element") {
    throw new Error(`Invalid imported content at ${path}: unknown node type`);
  }

  const tag = requireString(node.tag, `${path}.tag`);
  if (!isEditorialTag(tag)) {
    throw new Error(`Invalid imported content at ${path}.tag: unsupported element`);
  }

  const rawAttributes = requireRecord(node.attributes, `${path}.attributes`);
  const attributes: Record<string, string> = {};
  for (const [name, attribute] of Object.entries(rawAttributes)) {
    attributes[name] = requireString(attribute, `${path}.attributes.${name}`);
  }

  if (tag === "a" && attributes.href) {
    const href = attributes.href.trim();
    if (
      !href.startsWith("https://") &&
      !href.startsWith("http://") &&
      !href.startsWith("mailto:") &&
      !href.startsWith("tel:") &&
      !(href.startsWith("/") && !href.startsWith("//") && !href.includes("\\")) &&
      !href.startsWith("#")
    ) {
      throw new Error(`Invalid imported content at ${path}: unsupported link URL`);
    }
    if (attributes.target === "_blank") {
      attributes.rel = "noopener noreferrer";
    } else {
      delete attributes.target;
      delete attributes.rel;
    }
  }

  if (tag === "img") {
    parseEditorialImage(attributes, `${path}.attributes`);
  }

  return {
    type: "element",
    tag,
    attributes,
    children: requireArray(node.children, `${path}.children`).map((child, index) =>
      parseEditorialContentNode(child, `${path}.children[${index}]`),
    ),
  };
}

function parseEntry(value: unknown, path: string, isBlogPost: true): BlogPost;
function parseEntry(value: unknown, path: string, isBlogPost: false): TreatmentEntry;
function parseEntry(
  value: unknown,
  path: string,
  isBlogPost: boolean,
): BlogPost | EditorialEntry {
  const entry = requireRecord(value, path);
  const parsed: EditorialEntryBase = {
    ...parseEditorialSeoFields(entry, path),
    slug: requireString(entry.slug, `${path}.slug`),
    title: requireString(entry.title, `${path}.title`),
    ...(typeof entry.focusKeyword === "string"
      ? { focusKeyword: entry.focusKeyword }
      : {}),
    date: requireString(entry.date, `${path}.date`),
    excerpt: requireString(entry.excerpt, `${path}.excerpt`),
    featuredImage: parseEditorialImage(entry.featuredImage, `${path}.featuredImage`),
    content: requireArray(entry.content, `${path}.content`).map((node, index) =>
      parseEditorialContentNode(node, `${path}.content[${index}]`),
    ),
  };

  if (isBlogPost) {
    return {
      ...parsed,
      type: "post",
      category: requireString(entry.category, `${path}.category`),
    };
  }

  return { ...parsed, type: "treatment" };
}

function parseSitePage(value: unknown, path: string): ImportedSitePage {
  const page = requireRecord(value, path);
  return {
    ...parseEditorialSeoFields(page, path),
    slug: requireString(page.slug, `${path}.slug`),
    title: requireString(page.title, `${path}.title`),
    date: requireString(page.date, `${path}.date`),
    excerpt: requireString(page.excerpt, `${path}.excerpt`),
    featuredImage: parseEditorialImage(page.featuredImage, `${path}.featuredImage`),
    content: requireArray(page.content, `${path}.content`).map((node, index) =>
      parseEditorialContentNode(node, `${path}.content[${index}]`),
    ),
  };
}

const imported: unknown = importedContent;
const root = requireRecord(imported, "root");

export const blogPosts = requireArray(root.posts, "posts").map((post, index) =>
  parseEntry(post, `posts[${index}]`, true),
);

export const treatments = requireArray(root.treatments, "treatments")
  .map((treatment, index) => parseEntry(treatment, `treatments[${index}]`, false))
  .sort((a, b) => a.title.localeCompare(b.title));

export const sitePages: ImportedSitePage[] = Array.isArray(root.sitePages)
  ? root.sitePages.map((page, index) => parseSitePage(page, `sitePages[${index}]`))
  : [];

export function getSitePageBySlug(slug: string): ImportedSitePage | undefined {
  return sitePages.find((page) => page.slug === slug);
}

export const galleryImages = requireArray(root.galleryImages, "galleryImages").map(
  (value, index) => {
    const image = requireRecord(value, `galleryImages[${index}]`);
    return {
      src: requireString(image.src, `galleryImages[${index}].src`),
      alt: requireString(image.alt, `galleryImages[${index}].alt`),
      width: parseDimension(image.width, `galleryImages[${index}].width`),
      height: parseDimension(image.height, `galleryImages[${index}].height`),
    };
  },
);

export const editorialEntries: EditorialEntry[] = [...blogPosts, ...treatments];

const entriesBySlug = new Map(editorialEntries.map((entry) => [entry.slug, entry]));

export function getKnownEditorialImages(): EditorialImage[] {
  const images = new Map<string, EditorialImage>();
  const visit = (nodes: EditorialContentNode[]) => {
    for (const node of nodes) {
      if (node.type !== "element") {
        continue;
      }
      if (node.tag === "img") {
        const image = parseEditorialImage(node.attributes);
        if (image) images.set(image.src, image);
      }
      visit(node.children);
    }
  };

  for (const entry of editorialEntries) {
    if (entry.featuredImage) {
      images.set(entry.featuredImage.src, entry.featuredImage);
    }
    if (entry.ogImage) {
      images.set(entry.ogImage.src, entry.ogImage);
    }
    visit(entry.content);
  }
  for (const page of sitePages) {
    if (page.featuredImage) {
      images.set(page.featuredImage.src, page.featuredImage);
    }
    if (page.ogImage) {
      images.set(page.ogImage.src, page.ogImage);
    }
    visit(page.content);
  }
  return [...images.values()].sort((a, b) => a.alt.localeCompare(b.alt));
}

export function hasRichEditorialFormatting(nodes: EditorialContentNode[]): boolean {
  return nodes.some(
    (node) =>
      node.type === "element" &&
      (node.tag !== "p" ||
        Object.keys(node.attributes).length > 0 ||
        hasRichEditorialFormatting(node.children)),
  );
}

export function getEditorialEntry(slug: string): EditorialEntry | undefined {
  return entriesBySlug.get(slug);
}

export function isBlogPost(slug: string): boolean {
  return blogPosts.some((post) => post.slug === slug);
}
