ALTER TABLE admin_audit_log
  ADD INDEX admin_audit_actor_created (actor_email, created_at);
