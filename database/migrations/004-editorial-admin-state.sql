ALTER TABLE editorial_entries
  ADD COLUMN published_at_utc DATETIME NULL AFTER published_on,
  ADD COLUMN publication_timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN deleted_at TIMESTAMP NULL,
  ADD COLUMN deleted_by VARCHAR(254) NULL;
