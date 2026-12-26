-- Run this schema while connected to the @eliware/knit MariaDB database.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INT UNSIGNED NOT NULL,
  name VARCHAR(191) NOT NULL,
  applied_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (version),
  UNIQUE KEY uq_schema_migrations_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS runs (
  id VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  delivery_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  event VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  repository VARCHAR(255) DEFAULT NULL,
  ref VARCHAR(1024) DEFAULT NULL,
  before_sha VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  after_sha VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  target TEXT DEFAULT NULL,
  status ENUM('queued', 'running', 'succeeded', 'failed', 'ignored', 'unknown') NOT NULL,
  storage_limit_reached TINYINT(1) UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_runs_delivery_id (delivery_id),
  KEY ix_runs_created_at_id (created_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS steps (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  run_id VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  position INT UNSIGNED NOT NULL,
  command TEXT NOT NULL,
  status ENUM('succeeded', 'failed', 'skipped', 'unknown') NOT NULL,
  exit_code INT DEFAULT NULL,
  duration_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
  stdout LONGTEXT NOT NULL,
  stderr LONGTEXT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_steps_run_position (run_id, position),
  CONSTRAINT fk_steps_run
    FOREIGN KEY (run_id) REFERENCES runs (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS web_sessions (
  session_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  generation_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  session_data LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  expires_at DATETIME(6) DEFAULT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
    ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (session_hash),
  KEY ix_web_sessions_expiry (expires_at),
  CONSTRAINT chk_web_sessions_json CHECK (JSON_VALID(session_data))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO schema_migrations (version, name)
VALUES (1, '001-knit-schema')
ON DUPLICATE KEY UPDATE name = VALUES(name);
