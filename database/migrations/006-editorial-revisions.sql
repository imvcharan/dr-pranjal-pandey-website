CREATE TABLE IF NOT EXISTS editorial_revisions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  entry_id CHAR(36) NOT NULL,
  revision_type ENUM('CREATE', 'UPDATE', 'PUBLISH', 'TRASH', 'RESTORE') NOT NULL,
  snapshot JSON NOT NULL,
  actor_email VARCHAR(254) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX editorial_revisions_entry_created (entry_id, created_at)
);
