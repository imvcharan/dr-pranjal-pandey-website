ALTER TABLE appointments
  ADD COLUMN contact_consent_at TIMESTAMP NULL AFTER requester_ip_hash,
  ADD COLUMN contact_consent_notice_version VARCHAR(40) NULL AFTER contact_consent_at,
  ADD COLUMN closed_at TIMESTAMP NULL AFTER updated_at,
  ADD INDEX appointments_retention (status, closed_at),
  ADD INDEX appointments_patient_name (patient_name),
  ADD INDEX appointments_email (email);
