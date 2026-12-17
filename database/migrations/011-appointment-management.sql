CREATE TABLE IF NOT EXISTS appointments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  patient_name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  email VARCHAR(254) NULL,
  consultation_mode ENUM('IN_PERSON', 'ONLINE') NOT NULL,
  requested_date DATE NOT NULL,
  requested_time TIME NOT NULL,
  scheduled_date DATE NULL,
  scheduled_time TIME NULL,
  status ENUM('PENDING', 'CONTACTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED')
    NOT NULL DEFAULT 'PENDING',
  requester_ip_hash CHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX appointments_status_created (status, created_at),
  INDEX appointments_scheduled (scheduled_date, status),
  INDEX appointments_phone (phone)
);
