CREATE TABLE IF NOT EXISTS editorial_entries (
  id CHAR(36) NOT NULL PRIMARY KEY,
  type ENUM('POST', 'TREATMENT') NOT NULL,
  slug VARCHAR(191) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  published_on DATE NOT NULL,
  category VARCHAR(120) NULL,
  excerpt TEXT NOT NULL,
  featured_image JSON NULL,
  content JSON NOT NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX editorial_entries_type_published (type, published),
  INDEX editorial_entries_published_on (published_on)
);
