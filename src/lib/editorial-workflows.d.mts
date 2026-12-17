export function partitionRelatedEntries<T>(
  entries: T[],
  sidebarLimit?: number,
  carouselLimit?: number,
): {
  sidebarEntries: T[];
  carouselEntries: T[];
};

export function resolvePublicFeaturedImage<T>(
  databaseImage: T | null,
  importedImage: T | null,
): T | null;

export function getPublicationDateForSave(
  currentDate: string,
  currentPublishedAtUtc: string | undefined,
  submittedDate: string,
  submittedPublishedAtUtc: string,
): string;
