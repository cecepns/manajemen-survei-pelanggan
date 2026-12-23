-- ============================================================
-- Migration: 001_add_wilayah_columns.sql
-- Deskripsi: Menambahkan kolom wilayah (Provinsi, Kabupaten/Kota,
--            Kecamatan, Desa/Kelurahan) pada tabel pelanggan & survei
-- ============================================================

USE `survei_lapangan_db`;

-- Tambah kolom wilayah pada tabel pelanggan
ALTER TABLE `pelanggan`
  ADD COLUMN `provinsi_kode` VARCHAR(20) NULL AFTER `nama`,
  ADD COLUMN `provinsi_nama` VARCHAR(100) NULL AFTER `provinsi_kode`,
  ADD COLUMN `kabupaten_kode` VARCHAR(20) NULL AFTER `provinsi_nama`,
  ADD COLUMN `kabupaten_nama` VARCHAR(100) NULL AFTER `kabupaten_kode`,
  ADD COLUMN `kecamatan_kode` VARCHAR(20) NULL AFTER `kabupaten_nama`,
  ADD COLUMN `kecamatan_nama` VARCHAR(100) NULL AFTER `kecamatan_kode`,
  ADD COLUMN `desa_kode` VARCHAR(20) NULL AFTER `kecamatan_nama`,
  ADD COLUMN `desa_nama` VARCHAR(100) NULL AFTER `desa_kode`;

-- Tambah kolom wilayah pada tabel survei
ALTER TABLE `survei`
  ADD COLUMN `provinsi_kode` VARCHAR(20) NULL AFTER `nama`,
  ADD COLUMN `provinsi_nama` VARCHAR(100) NULL AFTER `provinsi_kode`,
  ADD COLUMN `kabupaten_kode` VARCHAR(20) NULL AFTER `provinsi_nama`,
  ADD COLUMN `kabupaten_nama` VARCHAR(100) NULL AFTER `kabupaten_kode`,
  ADD COLUMN `kecamatan_kode` VARCHAR(20) NULL AFTER `kabupaten_nama`,
  ADD COLUMN `kecamatan_nama` VARCHAR(100) NULL AFTER `kecamatan_kode`,
  ADD COLUMN `desa_kode` VARCHAR(20) NULL AFTER `kecamatan_nama`,
  ADD COLUMN `desa_nama` VARCHAR(100) NULL AFTER `desa_kode`;
