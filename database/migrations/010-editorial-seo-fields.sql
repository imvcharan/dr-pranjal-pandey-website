ALTER TABLE editorial_entries
  ADD COLUMN seo_title VARCHAR(255) NULL,
  ADD COLUMN meta_description VARCHAR(320) NULL,
  ADD COLUMN focus_keyword VARCHAR(191) NULL;
