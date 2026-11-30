-- STAGING-LARAGON-1 — AWAITING EXPLICIT APPROVAL
-- Do NOT run until the user authorizes STAGING-LARAGON-2 / this SQL.
-- Target: Laragon MySQL 8.4 on 127.0.0.1:3306
-- Does NOT modify schema or data inside `shopmind ai`.

-- 1) Dedicated database (idempotent)
CREATE DATABASE IF NOT EXISTS `shopmind_staging`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- 2) Dedicated application user (replace password before execution)
-- Password placeholder only — never commit the real password.
CREATE USER IF NOT EXISTS 'shopmind_staging_app'@'127.0.0.1'
  IDENTIFIED BY 'CHANGE_ME_STAGING_PASSWORD';

-- 3) Privileges ONLY on shopmind_staging (no access to `shopmind ai`)
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER,
      REFERENCES, CREATE TEMPORARY TABLES, LOCK TABLES, EXECUTE
  ON `shopmind_staging`.*
  TO 'shopmind_staging_app'@'127.0.0.1';

FLUSH PRIVILEGES;

-- 4) Verification queries (read-only)
-- SHOW GRANTS FOR 'shopmind_staging_app'@'127.0.0.1';
-- Expected: ONLY shopmind_staging.*
-- As shopmind_staging_app: USE `shopmind ai`;  -- must FAIL
-- As shopmind_staging_app: SELECT DATABASE(); after USE shopmind_staging; -- shopmind_staging
