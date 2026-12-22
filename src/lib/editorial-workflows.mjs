export function partitionRelatedEntries(
  entries,
  sidebarLimit = 3,
  carouselLimit = 5,
) {
  const sidebarEntries = entries.slice(0, sidebarLimit);
  const carouselCandidates = entries.slice(
    sidebarLimit,
    sidebarLimit + carouselLimit,
  );

  return {
    sidebarEntries,
    carouselEntries: carouselCandidates.length >= 2 ? carouselCandidates : [],
  };
}

export function resolvePublicFeaturedImage(databaseImage, importedImage) {
  return databaseImage ?? importedImage;
}

export function getUniqueEditorialCardImages(entries, rejectedSources = []) {
  const rejected = new Set(rejectedSources);
  const counts = new Map();
  for (const entry of entries) {
    const source = entry.image?.src;
    if (source && !rejected.has(source)) {
      counts.set(source, (counts.get(source) ?? 0) + 1);
    }
  }

  return new Map(
    entries
      .filter(({ image }) => image && counts.get(image.src) === 1)
      .map(({ slug, image }) => [slug, image]),
  );
}

const reservedEditorialSlugs = new Set([
  "about",
  "about-us",
  "admin",
  "api",
  "appointments",
  "blog",
  "conditions",
  "contact-us",
  "faqs",
  "gallery",
  "patient-stories",
  "thanks",
  "treatments",
]);

export function isReservedEditorialSlug(slug) {
  return reservedEditorialSlugs.has(slug);
}

export function getPublicationDateForSave(
  currentDate,
  currentPublishedAtUtc,
  submittedDate,
  submittedPublishedAtUtc,
) {
  const legacyTimestamp = `${currentDate} 00:00:00`;
  if (!currentPublishedAtUtc && submittedPublishedAtUtc === legacyTimestamp) {
    return currentDate;
  }
  return submittedDate;
}
