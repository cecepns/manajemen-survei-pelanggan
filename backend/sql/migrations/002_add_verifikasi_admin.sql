-- ============================================================
-- Migration: 002_add_verifikasi_admin.sql
-- Deskripsi: Menambahkan kolom verifikasi admin & keterangan admin
--            pada tabel survei
-- ============================================================

USE `survei_lapangan_db`;

ALTER TABLE `survei`
  ADD COLUMN `is_verified` TINYINT(1) NOT NULL DEFAULT 0 AFTER `keterangan`,
  ADD COLUMN `keterangan_admin` TEXT NULL AFTER `is_verified`,
  ADD COLUMN `verified_by` INT UNSIGNED NULL AFTER `keterangan_admin`,
  ADD COLUMN `verified_at` DATETIME NULL AFTER `verified_by`;
