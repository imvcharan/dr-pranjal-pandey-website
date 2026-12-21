UPDATE editorial_revisions
SET snapshot = JSON_REMOVE(
  snapshot,
  '$.treatmentSections[17]',
  '$.treatmentSections[16]',
  '$.treatmentSections[15]'
)
WHERE JSON_UNQUOTE(JSON_EXTRACT(snapshot, '$.type')) = 'treatment'
  AND JSON_TYPE(JSON_EXTRACT(snapshot, '$.treatmentSections')) = 'ARRAY'
  AND JSON_LENGTH(JSON_EXTRACT(snapshot, '$.treatmentSections')) = 18;
