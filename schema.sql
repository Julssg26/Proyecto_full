-- ══════════════════════════════════════════════════
--   IFIS – Industrial Fleet Intelligence System
--   Tenaris Tamsa / Innovation
--   Schema v2.0  (con 2FA y AI logs)
-- ══════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS ifis_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ifis_db;

-- ─── Usuarios ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(150)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  role          ENUM('admin','operator') NOT NULL DEFAULT 'operator',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─── Códigos OTP (2FA) ─────────────────────────────
CREATE TABLE IF NOT EXISTS otp_codes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT     NOT NULL,
  code        CHAR(6) NOT NULL,
  expires_at  DATETIME NOT NULL,
  used        TINYINT(1) NOT NULL DEFAULT 0,
  attempts    TINYINT(1) NOT NULL DEFAULT 0,   -- intentos fallidos (máx 3)
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_otp_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─── Equipos (activos) ─────────────────────────────
CREATE TABLE IF NOT EXISTS equipment (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(50)  NOT NULL UNIQUE,
  type        VARCHAR(100) NOT NULL,
  model       VARCHAR(100) NOT NULL,
  area        VARCHAR(100),
  status      ENUM('active','maintenance','inactive') NOT NULL DEFAULT 'active',
  hours_used  DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─── Mantenimiento ─────────────────────────────────
CREATE TABLE IF NOT EXISTS maintenance (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  equipment_id INT  NOT NULL,
  description  TEXT NOT NULL,
  date         DATE NOT NULL,
  status       ENUM('pending','in_progress','completed') NOT NULL DEFAULT 'pending',
  cost         DECIMAL(12,2) DEFAULT 0.00,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_maint_equipment
    FOREIGN KEY (equipment_id) REFERENCES equipment(id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- ─── Logs de IA (auditoría Gemini) ─────────────────
CREATE TABLE IF NOT EXISTS ai_logs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT  NOT NULL,
  type       ENUM('chat','report') NOT NULL,
  prompt     TEXT NOT NULL,
  response   MEDIUMTEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─── Índices ───────────────────────────────────────
CREATE INDEX idx_otp_user_used    ON otp_codes(user_id, used);
CREATE INDEX idx_otp_expires      ON otp_codes(expires_at);
CREATE INDEX idx_maint_equipment  ON maintenance(equipment_id);
CREATE INDEX idx_maint_status     ON maintenance(status);
CREATE INDEX idx_equip_status     ON equipment(status);
CREATE INDEX idx_ai_logs_user     ON ai_logs(user_id);
