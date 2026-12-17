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
