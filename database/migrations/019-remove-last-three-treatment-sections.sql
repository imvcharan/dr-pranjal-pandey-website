UPDATE editorial_entries
SET treatment_sections = JSON_REMOVE(
  treatment_sections,
  '$[17]',
  '$[16]',
  '$[15]'
)
WHERE treatment_sections IS NOT NULL
  AND JSON_TYPE(treatment_sections) = 'ARRAY'
  AND JSON_LENGTH(treatment_sections) = 18;
