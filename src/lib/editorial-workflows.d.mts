export function partitionRelatedEntries<T>(
  entries: T[],
  sidebarLimit?: number,
  carouselLimit?: number,
): {
  sidebarEntries: T[];
  carouselEntries: T[];
};

export function getPublicationDateForSave(
  currentDate: string,
  currentPublishedAtUtc: string | undefined,
  submittedDate: string,
  submittedPublishedAtUtc: string,
): string;
