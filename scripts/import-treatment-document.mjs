import nextEnv from "@next/env";
import mysql from "mysql2/promise";
import { isDeepStrictEqual } from "node:util";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getMysqlConnectionOptions } from "./mysql-config.mjs";

nextEnv.loadEnvConfig(process.cwd());

const sectionKeys = [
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
];

const documentTitleSlugs = {
  Neurocysticercosis: ["neurocysticercosis"],
  "Minimally Invasive Spine Surgery": ["minimally-invasive-spine-surgery"],
  "Intradural Extramedullary Tumour Surgery": ["intradural-extramedullar-tumor"],
  "Atlanto-Axial Dislocation Specialist": ["atlanto-axial-dislocation"],
  "Cervical Spondylotic Myelopathy Treatment": ["cervical-spondylotic-myleopathy"],
  "Spondylolisthesis Treatment": ["spondylolisthesis"],
  "Lumbar PIVD Treatment": ["lumbar-pivd"],
  "Sciatica Treatment": ["sciatica"],
  "Endoscopic Brain Surgery": ["endoscopic-brain-surgery"],
  "Chronic Subdural Hematoma Treatment": ["chronic-subdural-hematoma"],
  "Back Pain Treatment": ["back-pain-treatment"],
  "Hydrocephalus Treatment": ["hydrocephalus"],
  "Headache Treatment": ["headache-treatment"],
  "Migraine Treatment": ["migraine-treatment"],
  "Neuro Infections Treatment": ["neuro-infections-treatment"],
  "Spine Disorders Treatment": ["spine-disorders-treatment"],
  "Epilepsy Treatment": ["epilepsy-treatment"],
  "Dementia Treatment": ["dementia-treatment"],
  "Stroke Paralysis Treatment": ["stroke-paralysis-treatment"],
  "Brain Hemorrhage Treatment": ["brain-hemorrhage-treatment"],
  "Brain Tumor Treatment and Surgery": ["brain-tumor-surgery-delhi"],
};

const missingDocumentSlugs = new Set([
  "cerebral-palsy-treatment",
  "parkinsons-disease-treatment",
]);
const document = JSON.parse(
  await readFile(resolve("src/data/treatment-document-content.json"), "utf8"),
);

function assertDocumentContent() {
  if (
    !Array.isArray(document) ||
    document.length !== Object.keys(documentTitleSlugs).length
  ) {
    throw new Error("Treatment document content does not match the expected title inventory.");
  }

  const seenTitles = new Set();
  for (const entry of document) {
    if (
      !Object.hasOwn(documentTitleSlugs, entry.title) ||
      seenTitles.has(entry.title) ||
      !Array.isArray(entry.sections) ||
      entry.sections.length !== sectionKeys.length
    ) {
      throw new Error(`Invalid treatment document entry: ${entry.title}.`);
    }
    seenTitles.add(entry.title);
    for (let index = 0; index < sectionKeys.length; index += 1) {
      const section = entry.sections[index];
      if (
        section.key !== sectionKeys[index] ||
        !Array.isArray(section.content) ||
        section.content.length === 0
      ) {
        throw new Error(`Invalid ${entry.title} section ${sectionKeys[index]}.`);
      }
    }
  }
}

function parseJson(value, label) {
  if (value === null || typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error(`Cannot import treatment content because ${label} contains invalid JSON.`, {
      cause: error,
    });
  }
}

function getTreatmentName(title) {
  return title
    .trim()
    .replace(/\s+(?:in\s+|near\s+)?(?:new\s+)?delhi(?:\s+ncr)?.*$/i, "")
    .replace(/\s+(?:specialist|specialists|doctor|doctors)$/i, "")
    .replace(/\s+(?:treatment\s+(?:and|&)\s+surgery|surgery\s+(?:and|&)\s+treatment|treatment)$/i, "")
    .trim() || title.trim();
}

function isImageRelevant(title, image) {
  const words = getTreatmentName(title)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(
      (word) =>
        word.length > 3 &&
        !["delhi", "doctor", "specialist", "surgery", "treatment"].includes(word),
    );
  const altWords = new Set(
    image.alt
      .toLowerCase()
      .replace(/tumou?r/g, "tumor")
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .map((word) => (word === "spinal" ? "spine" : word)),
  );
  return words.some((word) => {
    const normalized = word.replace(/tumou?r/g, "tumor");
    return (
      altWords.has(normalized) ||
      altWords.has(`${normalized}s`) ||
      altWords.has(`${normalized}es`) ||
      (normalized.endsWith("y") && altWords.has(`${normalized.slice(0, -1)}ies`))
    );
  });
}

function getImageSection(image) {
  const alt = image.alt.toLowerCase();
  if (/\b(symptoms?|signs?|clinical manifestations?|warning)\b/.test(alt)) {
    return "symptoms";
  }
  if (/\b(causes?|risk factors?|transmission|etiology)\b/.test(alt)) {
    return "causes-risk-factors";
  }
  if (/\b(diagnosis|imaging|mri|ct scan|scan)\b/.test(alt)) {
    return "how-it-works";
  }
  if (/\b(procedure|surgical resection|surgery steps|microsurgical)\b/.test(alt)) {
    return "procedure";
  }
  if (/\b(technique|endoscopic|minimally invasive|keyhole)\b/.test(alt)) {
    return "technology";
  }
  return "treatment-overview";
}

function addRelevantImage(sections, title, image) {
  if (!image || !isImageRelevant(title, image)) {
    return null;
  }
  const target = sections.find((section) => section.key === getImageSection(image));
  if (!target) {
    throw new Error(`Missing image section for ${title}.`);
  }
  target.content.push({
    type: "element",
    tag: "figure",
    attributes: {},
    children: [
      {
        type: "element",
        tag: "img",
        attributes: {
          src: image.src,
          alt: image.alt,
          width: String(image.width),
          height: String(image.height),
        },
        children: [],
      },
      ...(image.alt
        ? [{
            type: "element",
            tag: "figcaption",
            attributes: {},
            children: [{ type: "text", text: image.alt }],
          }]
        : []),
    ],
  });
  return image.src;
}

function getImages(nodes, images = []) {
  for (const node of nodes ?? []) {
    if (node.type !== "element") continue;
    if (node.tag === "img") {
      const image = node.attributes;
      if (
        typeof image.src === "string" &&
        typeof image.alt === "string" &&
        Number(image.width) > 0 &&
        Number(image.height) > 0
      ) {
        images.push({
          src: image.src,
          alt: image.alt,
          width: Number(image.width),
          height: Number(image.height),
        });
      }
    }
    getImages(node.children, images);
  }
  return images;
}

function makePreviousRevision(row) {
  const treatmentSections = parseJson(row.treatment_sections, `${row.slug}.treatment_sections`);
  return {
    type: "treatment",
    slug: row.slug,
    title: row.title,
    ...(row.seo_title ? { seoTitle: row.seo_title } : {}),
    ...(row.meta_description ? { metaDescription: row.meta_description } : {}),
    ...(row.focus_keyword ? { focusKeyword: row.focus_keyword } : {}),
    date: row.published_on,
    publishedAtUtc: row.published_at_utc || `${row.published_on} 00:00:00`,
    publicationTimezone: row.publication_timezone || "Asia/Kolkata",
    category: row.category,
    excerpt: row.excerpt,
    featuredImage: parseJson(row.featured_image, `${row.slug}.featured_image`),
    content: parseJson(row.content, `${row.slug}.content`),
    ...(Array.isArray(treatmentSections) ? { treatmentSections } : {}),
    published: Boolean(row.published),
  };
}

assertDocumentContent();
const database = await mysql.createConnection({
  ...getMysqlConnectionOptions(),
  dateStrings: true,
});

try {
  await database.beginTransaction();
  try {
    const [rows] = await database.query(
      `SELECT id, type, slug, title, seo_title, meta_description, focus_keyword,
        DATE_FORMAT(published_on, '%Y-%m-%d') AS published_on,
        DATE_FORMAT(published_at_utc, '%Y-%m-%d %H:%i:%s') AS published_at_utc,
        publication_timezone, category, excerpt, featured_image, content,
        treatment_sections, published
      FROM editorial_entries
      WHERE type = 'TREATMENT' AND deleted_at IS NULL
      FOR UPDATE`,
    );
    const rowsBySlug = new Map(rows.map((row) => [row.slug, row]));
    const expectedTargetSlugs = Object.values(documentTitleSlugs).flat();
    const unknownTargetSlugs = expectedTargetSlugs.filter((slug) => !rowsBySlug.has(slug));
    const missingDocumentEntries = rows
      .filter((row) => !expectedTargetSlugs.includes(row.slug))
      .map((row) => row.slug);

    if (
      unknownTargetSlugs.length ||
      missingDocumentEntries.length !== missingDocumentSlugs.size ||
      missingDocumentEntries.some((slug) => !missingDocumentSlugs.has(slug))
    ) {
      throw new Error(
        `Treatment inventory mismatch; missing targets: ${unknownTargetSlugs.join(", ") || "none"}; ` +
        `entries absent from the document: ${missingDocumentEntries.join(", ") || "none"}.`,
      );
    }

    let updated = 0;
    for (const entry of document) {
      for (const slug of documentTitleSlugs[entry.title]) {
        const row = rowsBySlug.get(slug);
        const featuredImage = parseJson(row.featured_image, `${slug}.featured_image`);
        const sections = structuredClone(entry.sections);
        const featuredImageSrc = addRelevantImage(sections, row.title, featuredImage);
        const originalContent = parseJson(row.content, `${slug}.content`);
        const existingImages = getImages(originalContent)
          .filter(
            (image) =>
            image.src !== featuredImageSrc &&
            isImageRelevant(row.title, image) &&
            !sections.some((section) =>
              JSON.stringify(section.content).includes(image.src),
            ),
          )
          .sort(
            (left, right) =>
              Number(getImageSection(right) !== "treatment-overview") -
              Number(getImageSection(left) !== "treatment-overview"),
          );
        const candidateImage = existingImages[0];
        if (candidateImage) {
          addRelevantImage(sections, row.title, candidateImage);
        }
        const currentSections = parseJson(row.treatment_sections, `${slug}.treatment_sections`);
        if (isDeepStrictEqual(currentSections, sections)) {
          continue;
        }

        await database.execute(
          `INSERT INTO editorial_revisions (entry_id, revision_type, snapshot, actor_email)
          VALUES (?, 'UPDATE', ?, 'system:treatment-document-import')`,
          [row.id, JSON.stringify(makePreviousRevision(row))],
        );
        await database.execute(
          "UPDATE editorial_entries SET treatment_sections = ? WHERE id = ? AND deleted_at IS NULL",
          [JSON.stringify(sections), row.id],
        );
        await database.execute(
          `INSERT INTO admin_audit_log
            (actor_email, action, entity_type, entity_id, details)
          VALUES (?, 'ENTRY_UPDATED', 'EDITORIAL_ENTRY', ?, ?)`,
          [
            "system:treatment-document-import",
            row.id,
            JSON.stringify({ title: row.title, source: "a1.docx" }),
          ],
        );
        updated += 1;
      }
    }

    await database.commit();
    console.log(
      `Treatment document import complete: ${updated} entries updated; ` +
      `${missingDocumentEntries.length} entries not included in the DOCX and left unchanged.`,
    );
  } catch (error) {
    await database.rollback();
    throw error;
  }
} finally {
  await database.end();
}
