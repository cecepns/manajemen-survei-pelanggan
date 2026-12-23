-- ============================================================
-- Migration: 003_add_alamat_tikor.sql
-- Deskripsi: Menambahkan kolom alamat_tikor (alamat otomatis
--            hasil reverse geocoding dari titik koordinat GPS)
-- ============================================================

USE `survei_lapangan_db`;

ALTER TABLE `survei`
  ADD COLUMN `alamat_tikor` TEXT NULL AFTER `akurasi_gps`;
