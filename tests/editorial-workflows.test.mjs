import assert from "node:assert/strict";
import test from "node:test";
import {
  getPublicationDateForSave,
  partitionRelatedEntries,
  resolvePublicFeaturedImage,
} from "../src/lib/editorial-workflows.mjs";

test("related entries are split without duplicating sidebar items in the carousel", () => {
  const entries = ["one", "two", "three", "four", "five"];
  const { sidebarEntries, carouselEntries } = partitionRelatedEntries(entries);

  assert.deepEqual(sidebarEntries, ["one", "two", "three"]);
  assert.deepEqual(carouselEntries, ["four", "five"]);
  assert.equal(
    sidebarEntries.some((entry) => carouselEntries.includes(entry)),
    false,
  );
});

test("the carousel is omitted when fewer than two entries remain after the sidebar", () => {
  for (const entries of [["one", "two"], ["one", "two", "three", "four"]]) {
    const { sidebarEntries, carouselEntries } = partitionRelatedEntries(entries);
    assert.deepEqual(sidebarEntries, entries.slice(0, 3));
    assert.deepEqual(carouselEntries, []);
  }
});

test("public treatment cards use imported images when database records lack one", () => {
  const importedImage = { src: "/images/site-content/treatment.png" };
  assert.equal(resolvePublicFeaturedImage(null, importedImage), importedImage);
});

test("public treatment cards prefer a featured image stored in the database", () => {
  const databaseImage = { src: "/images/site-content/database.png" };
  const importedImage = { src: "/images/site-content/imported.png" };
  assert.equal(resolvePublicFeaturedImage(databaseImage, importedImage), databaseImage);
});

test("saving an unchanged legacy timestamp preserves its publication date across timezones", () => {
  const currentDate = "2026-12-17";
  const legacyTimestamp = `${currentDate} 00:00:00`;
  const localParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date("2026-12-17T00:00:00Z"));
  const localDate = `${localParts.find((part) => part.type === "year").value}-${localParts.find((part) => part.type === "month").value}-${localParts.find((part) => part.type === "day").value}`;

  assert.equal(localDate, "2026-12-16");
  assert.equal(
    getPublicationDateForSave(currentDate, undefined, localDate, legacyTimestamp),
    currentDate,
  );
});

test("changing a legacy entry's scheduled date uses the newly selected date", () => {
  assert.equal(
    getPublicationDateForSave(
      "2026-12-17",
      undefined,
      "2026-12-18",
      "2026-12-18 00:00:00",
    ),
    "2026-12-18",
  );
});
