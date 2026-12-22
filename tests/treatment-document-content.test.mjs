import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const content = JSON.parse(
  await readFile(
    new URL("../src/data/treatment-document-content.json", import.meta.url),
    "utf8",
  ),
);
const wordpressContent = JSON.parse(
  await readFile(
    new URL("../src/data/wordpress-content.json", import.meta.url),
    "utf8",
  ),
);
const documentTitleSlugs = JSON.parse(
  await readFile(
    new URL("../src/data/treatment-document-slugs.json", import.meta.url),
    "utf8",
  ),
);
const packageConfiguration = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);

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

function validateNode(node) {
  if (node.type === "text") {
    assert.equal(typeof node.text, "string");
    return;
  }
  assert.equal(node.type, "element");
  assert.ok(
    [
      "a", "b", "blockquote", "br", "caption", "em", "figure", "figcaption",
      "h2", "h3", "h4", "h5", "hr", "i", "img", "li", "ol", "p", "s",
      "strong", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "u", "ul",
    ].includes(node.tag),
  );
  node.children.forEach(validateNode);
}

test("DOCX content maps 21 treatment guides to all 15 supported sections", () => {
  assert.equal(content.length, 21);
  for (const entry of content) {
    assert.equal(entry.sections.length, sectionKeys.length, entry.title);
    assert.deepEqual(
      entry.sections.map((section) => section.key),
      sectionKeys,
      entry.title,
    );
    for (const section of entry.sections) {
      assert.ok(section.content.length > 0, `${entry.title}: ${section.key} is empty`);
      section.content.forEach(validateNode);
    }
  }
});

test("structured treatment guides map to existing imported treatment slugs", () => {
  const importedSlugs = new Set(
    wordpressContent.treatments.map((entry) => entry.slug),
  );
  const mappedSlugs = Object.values(documentTitleSlugs).flat();

  assert.equal(Object.keys(documentTitleSlugs).length, content.length);
  assert.equal(new Set(mappedSlugs).size, mappedSlugs.length);
  for (const entry of content) {
    const slugs = documentTitleSlugs[entry.title];
    assert.ok(Array.isArray(slugs) && slugs.length > 0, entry.title);
    for (const slug of slugs) {
      assert.ok(importedSlugs.has(slug), `${entry.title} maps to missing slug ${slug}`);
    }
  }
});

test("treatment seed entries have unique titles and slugs", () => {
  const treatments = wordpressContent.treatments;
  const titles = treatments.map((entry) => entry.title.trim().toLowerCase());
  const slugs = treatments.map((entry) => entry.slug);

  assert.equal(new Set(titles).size, titles.length);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.equal(titles.filter((title) => title === "back pain").length, 1);
  assert.equal(
    slugs.includes("neuro-infections-treatment-2"),
    false,
  );
});

test("treatment entries have unique, patient-focused hero introductions", () => {
  const treatments = wordpressContent.treatments;
  const introductions = treatments.map((entry) => entry.excerpt.trim());

  assert.ok(introductions.every((introduction) => introduction.length >= 80));
  assert.ok(introductions.every((introduction) => introduction.length <= 300));
  assert.equal(new Set(introductions).size, introductions.length);
  assert.ok(
    introductions.every(
      (introduction) =>
        !/Dr\.\s*Pranjal|M\.?Ch|years? of experience|\[\.\.\.\]|…/i.test(
          introduction,
        ),
    ),
  );
});

test("database setup imports structured treatment content after migrations and seeding", () => {
  assert.deepEqual(packageConfiguration.scripts["db:setup"].split(" && "), [
    "npm run db:migrate",
    "npm run db:seed",
    "npm run content:import-treatments",
  ]);
});

test("DOCX structure retains authored lists and recovery timeline tables", () => {
  let listNodes = 0;
  let tableNodes = 0;
  const visit = (nodes) => {
    for (const node of nodes) {
      if (node.type !== "element") continue;
      if (node.tag === "ol" || node.tag === "ul") listNodes += 1;
      if (node.tag === "table") tableNodes += 1;
      visit(node.children);
    }
  };
  for (const entry of content) {
    for (const section of entry.sections) visit(section.content);
  }
  assert.ok(listNodes > 100);
  assert.equal(tableNodes, 12);
});
