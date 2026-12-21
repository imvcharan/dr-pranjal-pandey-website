DELETE duplicate_entry, duplicate_revision
FROM editorial_entries AS duplicate_entry
JOIN editorial_entries AS canonical_entry
  ON canonical_entry.type = 'TREATMENT'
  AND canonical_entry.slug = 'back-pain-treatment'
LEFT JOIN editorial_revisions AS duplicate_revision
  ON duplicate_revision.entry_id = duplicate_entry.id
WHERE duplicate_entry.type = 'TREATMENT'
  AND duplicate_entry.slug = 'neuro-infections-treatment-2'
  AND duplicate_entry.title = 'Back Pain';
