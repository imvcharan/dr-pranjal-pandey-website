const treatmentVideoIds: Record<string, string[]> = {
  "neuro-infections-treatment": ["QZL4dYvKU5g", "TsqTeOdy6_E"],
  "dementia-treatment": ["35wDAAKfNY0"],
  "brain-tumor-surgery-delhi": ["35wDAAKfNY0"],
};

export function getTreatmentVideoIds(slug: string): string[] {
  return treatmentVideoIds[slug] ?? [];
}
