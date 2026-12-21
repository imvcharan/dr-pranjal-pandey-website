import {
  parseEditorialContentNode,
  treatmentSectionKeys,
  type EditorialContentNode,
  type EditorialImage,
  type TreatmentSection,
  type TreatmentSectionKey,
} from "@/lib/editorial-content";
import { treatmentOverviews } from "@/lib/treatment-overviews";
import {
  treatmentSectionDrafts,
  type TreatmentSectionDraft,
} from "@/lib/treatment-section-drafts";

export const treatmentSectionDefinitions: {
  key: TreatmentSectionKey;
  title: string;
}[] = [
  { key: "treatment-overview", title: "Treatment Overview" },
  { key: "what-is", title: "What Is Treatment?" },
  { key: "why-needed", title: "Why Is This Treatment Needed?" },
  { key: "symptoms", title: "Common Symptoms & Conditions" },
  { key: "causes-risk-factors", title: "Causes & Risk Factors" },
  { key: "who-needs", title: "Who Needs This Treatment?" },
  { key: "types", title: "Types of Treatment" },
  { key: "how-it-works", title: "How Does the Treatment Work?" },
  { key: "procedure", title: "Treatment Procedure: Step-by-Step" },
  { key: "benefits", title: "Benefits of Treatment" },
  { key: "technology", title: "Advanced Technology & Techniques" },
  { key: "preparation", title: "Preparation Before Treatment" },
  { key: "recovery", title: "Recovery & Aftercare" },
  { key: "results", title: "Expected Results & Timeline" },
  { key: "risks", title: "Possible Risks & Side Effects" },
];

export function getTreatmentSectionTitle(key: TreatmentSectionKey, title: string) {
  const definition = treatmentSectionDefinitions.find((section) => section.key === key);
  if (!definition) {
    throw new Error(`Unknown treatment section: ${key}`);
  }
  const treatmentName = getTreatmentName(title);
  if (key === "what-is") {
    return `What Is ${treatmentName}?`;
  }
  if (key === "types") {
    return `Types of ${treatmentName}`;
  }
  if (key === "benefits") {
    return `Benefits of ${treatmentName}`;
  }
  return definition.title;
}

function getTreatmentName(title: string) {
  return title
    .trim()
    .replace(/\s+(?:in\s+|near\s+)?(?:new\s+)?delhi(?:\s+ncr)?.*$/i, "")
    .replace(/\s+(?:specialist|specialists|doctor|doctors)$/i, "")
    .replace(/\s+(?:treatment\s+(?:and|&)\s+surgery|surgery\s+(?:and|&)\s+treatment|treatment)$/i, "")
    .trim() || title.trim();
}

function getNodeText(node: EditorialContentNode): string {
  return node.type === "text"
    ? node.text
    : node.children.map(getNodeText).join("");
}

function getNormalizedHeading(node: EditorialContentNode) {
  return getNodeText(node)
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isTreatmentHeading(
  node: EditorialContentNode,
): node is Extract<EditorialContentNode, { type: "element" }> {
  return node.type === "element" &&
    (node.tag === "h2" || node.tag === "h3" || node.tag === "h4" || node.tag === "h5");
}

function isTreatmentHeroCredentials(node: EditorialContentNode) {
  const text = getNodeText(node).replace(/\s+/g, " ").trim().toLowerCase();
  return text.includes("mbbs") &&
    /m\.?\s*ch/.test(text) &&
    /years? of experience/.test(text);
}

function isTreatmentHeroAction(node: EditorialContentNode) {
  if (node.type !== "element" || node.tag !== "a") {
    return false;
  }
  const text = getNodeText(node)
    .replace(/[^a-z]+/gi, " ")
    .trim()
    .toLowerCase();
  const href = node.attributes.href?.toLowerCase() ?? "";
  return text === "call us" ||
    text === "call now" ||
    text === "book appointment" ||
    href.endsWith("#contact");
}

function removeRepeatedTreatmentHeroContent(
  title: string,
  nodes: EditorialContentNode[],
) {
  const normalizedTitle = getNormalizedHeading({
    type: "text",
    text: title,
  });
  return nodes.filter((node, index) => {
    if (index >= 8) {
      return true;
    }
    if (isTreatmentHeroCredentials(node) || isTreatmentHeroAction(node)) {
      return false;
    }
    const text = getNormalizedHeading(node);
    if (
      index < 6 &&
      text === "dr pranjal pandey"
    ) {
      return false;
    }
    return !(
      index < 6 &&
      isTreatmentHeading(node) &&
      (
        text === normalizedTitle ||
        normalizedTitle.startsWith(`${text} `) ||
        text.startsWith(`${normalizedTitle} treatment`)
      )
    );
  });
}

function classifyTreatmentHeading(heading: string): TreatmentSectionKey | undefined {
  if (heading === "related treatments") {
    return undefined;
  }
  if (/\b(risk|risks|complications?|side effects?|adverse effects?)\b/.test(heading)) {
    return "risks";
  }
  if (/\b(benefits?|advantages?)\b/.test(heading)) {
    return "benefits";
  }
  if (/\b(preparation|prepare|before treatment|before surgery|preoperative)\b/.test(heading)) {
    return "preparation";
  }
  if (/\b(recovery|aftercare|after treatment|postoperative|rehabilitation)\b/.test(heading)) {
    return "recovery";
  }
  if (/\b(results?|outcomes?|prognosis|timeline|outlook)\b/.test(heading)) {
    return "results";
  }
  if (/\b(technology|techniques?|endoscopic|robotic|minimally invasive|keyhole)\b/.test(heading)) {
    return "technology";
  }
  if (/\b(procedure|step by step|surgical steps|surgery)\b/.test(heading)) {
    return "procedure";
  }
  if (/\b(types?|kinds?|classification|forms of)\b/.test(heading)) {
    return "types";
  }
  if (/\b(symptoms?|signs?|manifestations?|clinical features?)\b/.test(heading)) {
    return "symptoms";
  }
  if (/\b(causes?|risk factors?|prevention|etiology|origins?)\b/.test(heading)) {
    return "causes-risk-factors";
  }
  if (/\b(who needs|who should|candidates?|indications?|when should i)\b/.test(heading)) {
    return "who-needs";
  }
  if (/\b(why.*(needed|required|necessary)|need.*treatment)\b/.test(heading)) {
    return "why-needed";
  }
  if (/^(what is|understanding|definition of)\b/.test(heading)) {
    return "what-is";
  }
  if (/\b(how.*work|mechanism|treatment options?|treatment plan|management|therap(y|ies)|diagnosis)\b/.test(heading)) {
    return "how-it-works";
  }
  if (/^(overview|introduction|about|summary)\b/.test(heading)) {
    return "treatment-overview";
  }
  return undefined;
}

function isRemovedTreatmentHeading(heading: string) {
  return (
    /^(contact|book|appointment|call)\b/.test(heading) ||
    /\b(faqs?|frequently asked questions|common questions)\b/.test(heading) ||
    /why choose|why select|our clinic|our expertise|meet our/.test(heading)
  );
}

function hasSectionCopy(nodes: EditorialContentNode[]) {
  return nodes.some((node) => {
    if (
      node.type !== "element" ||
      /^h[2-5]$/.test(node.tag) ||
      node.tag === "img" ||
      node.tag === "figure"
    ) {
      return false;
    }
    return getNodeText(node).replace(/\s+/g, " ").trim().length > 60;
  });
}

function toParagraph(text: string): EditorialContentNode {
  return {
    type: "element",
    tag: "p",
    attributes: {},
    children: [{ type: "text", text }],
  };
}

function toDraftNodes(draft: TreatmentSectionDraft): EditorialContentNode[] {
  return typeof draft === "string" ? [toParagraph(draft)] : draft;
}

function toSectionSubheading(node: EditorialContentNode): EditorialContentNode {
  if (node.type !== "element" || node.tag !== "h2") {
    return node;
  }
  return { ...node, tag: "h3" };
}

export function getEmptyTreatmentSections(): TreatmentSection[] {
  return treatmentSectionDefinitions.map(({ key }) => ({ key, content: [] }));
}

export function parseTreatmentSections(
  value: unknown,
  path = "treatmentSections",
): TreatmentSection[] {
  if (!Array.isArray(value) || value.length !== treatmentSectionKeys.length) {
    throw new Error(`Invalid ${path}: expected ${treatmentSectionKeys.length} sections.`);
  }

  return value.map((section, index) => {
    if (typeof section !== "object" || section === null || Array.isArray(section)) {
      throw new Error(`Invalid ${path}[${index}]: expected a section object.`);
    }
    const record = section as Record<string, unknown>;
    const expectedKey = treatmentSectionKeys[index];
    if (record.key !== expectedKey || !Array.isArray(record.content)) {
      throw new Error(`Invalid ${path}[${index}]: section key or content is invalid.`);
    }
    return {
      key: expectedKey,
      content: record.content.map((node, nodeIndex) =>
        parseEditorialContentNode(node, `${path}[${index}].content[${nodeIndex}]`),
      ),
    };
  });
}

export function buildTreatmentSectionsFromLegacy(
  title: string,
  legacyContent: EditorialContentNode[],
  featuredImage?: EditorialImage | null,
  slug?: string,
): TreatmentSection[] {
  const sections = getEmptyTreatmentSections();
  const indexByKey = new Map(sections.map((section, index) => [section.key, index]));
  let activeSection: TreatmentSectionKey = "treatment-overview";
  let skipRelatedTreatments = false;
  let removedSectionHeadingLevel: number | null = null;

  for (const node of removeRepeatedTreatmentHeroContent(title, legacyContent)) {
    if (isTreatmentHeading(node)) {
      const heading = getNormalizedHeading(node);
      if (heading === "related treatments") {
        skipRelatedTreatments = true;
        removedSectionHeadingLevel = null;
        continue;
      }
      skipRelatedTreatments = false;
      if (isRemovedTreatmentHeading(heading)) {
        removedSectionHeadingLevel = Number(node.tag.slice(1));
        continue;
      }
      const nextSection = classifyTreatmentHeading(heading);
      if (
        removedSectionHeadingLevel !== null &&
        (Number(node.tag.slice(1)) > removedSectionHeadingLevel || !nextSection)
      ) {
        continue;
      }
      removedSectionHeadingLevel = null;
      activeSection = nextSection ?? activeSection;
    }
    if (skipRelatedTreatments || removedSectionHeadingLevel !== null) {
      continue;
    }
    const sectionIndex = indexByKey.get(activeSection);
    if (sectionIndex === undefined) {
      throw new Error(`Missing treatment section: ${activeSection}`);
    }
    sections[sectionIndex].content.push(toSectionSubheading(node));
  }

  const overviewCopy = slug ? treatmentOverviews[slug] : undefined;
  const overview = sections[indexByKey.get("treatment-overview") ?? 0];
  if (overviewCopy && !hasSectionCopy(overview.content)) {
    overview.content.unshift(toParagraph(overviewCopy));
  }

  const sectionDrafts = slug ? treatmentSectionDrafts[slug] : undefined;
  if (sectionDrafts) {
    for (const key of treatmentSectionKeys) {
      const draft = sectionDrafts[key];
      const sectionIndex = indexByKey.get(key);
      if (draft && sectionIndex !== undefined && !hasSectionCopy(sections[sectionIndex].content)) {
        sections[sectionIndex].content.unshift(...toDraftNodes(draft));
      }
    }
  }

  if (
    featuredImage &&
    isFeaturedImageRelevant(title, featuredImage) &&
    !sections.some((section) => containsImage(section.content, featuredImage.src))
  ) {
    const targetKey = getFeaturedImageSection(featuredImage.alt);
    const target = sections[indexByKey.get(targetKey) ?? 0];
    target.content.push({
      type: "element",
      tag: "figure",
      attributes: {},
      children: [
        {
          type: "element",
          tag: "img",
          attributes: {
            src: featuredImage.src,
            alt: featuredImage.alt,
            width: String(featuredImage.width),
            height: String(featuredImage.height),
          },
          children: [],
        },
        ...(featuredImage.alt
          ? [{
              type: "element" as const,
              tag: "figcaption" as const,
              attributes: {},
              children: [{ type: "text" as const, text: featuredImage.alt }],
            }]
          : []),
      ],
    });
  }

  return sections;
}

function isFeaturedImageRelevant(title: string, image: EditorialImage) {
  const titleWords = getTreatmentName(title)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3);
  const alt = image.alt.toLowerCase();
  return titleWords.some((word) => alt.includes(word));
}

function containsImage(nodes: EditorialContentNode[], src: string): boolean {
  return nodes.some((node) =>
    node.type === "element" &&
    (node.tag === "img" && node.attributes.src === src ||
      containsImage(node.children, src)),
  );
}

function getFeaturedImageSection(alt: string): TreatmentSectionKey {
  const text = alt.toLowerCase();
  if (/\b(stages?|transmission|overview|multiple aspects)\b/.test(text)) {
    return "treatment-overview";
  }
  if (/\b(symptoms?|signs?|clinical manifestations?|warning)\b/.test(text)) {
    return "symptoms";
  }
  if (/\b(causes?|risk factors?|transmission|etiology)\b/.test(text)) {
    return "causes-risk-factors";
  }
  if (/\b(diagnosis|imaging|mri|ct scan|scan)\b/.test(text)) {
    return "how-it-works";
  }
  if (/\b(procedure|surgical resection|surgery steps|microsurgical)\b/.test(text)) {
    return "procedure";
  }
  if (/\b(technique|endoscopic|minimally invasive|keyhole)\b/.test(text)) {
    return "technology";
  }
  return "treatment-overview";
}

export function hasTreatmentSectionContent(nodes: EditorialContentNode[]): boolean {
  return nodes.some((node) =>
    node.type === "text"
      ? Boolean(node.text.trim())
      : node.tag === "img" || hasTreatmentSectionContent(node.children),
  );
}
