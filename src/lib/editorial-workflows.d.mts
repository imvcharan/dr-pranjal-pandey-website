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

export function getUniqueEditorialCardImages<T extends { src: string } | null>(
  entries: Array<{ slug: string; image: T }>,
  rejectedSources?: string[],
): Map<string, NonNullable<T>>;

export function isReservedEditorialSlug(slug: string): boolean;

export function getPublicationDateForSave(
  currentDate: string,
  currentPublishedAtUtc: string | undefined,
  submittedDate: string,
  submittedPublishedAtUtc: string,
): string;
