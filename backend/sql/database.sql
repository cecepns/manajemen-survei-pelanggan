-- ============================================================
-- Database: Manajemen Survei Lapangan
-- Engine: MySQL 8.0+ / MariaDB 10.4+
-- ============================================================

CREATE DATABASE IF NOT EXISTS `survei_lapangan_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `survei_lapangan_db`;

-- ------------------------------------------------------------
-- Table: users
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `survei`;
DROP TABLE IF EXISTS `pelanggan`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nama` VARCHAR(120) NOT NULL,
  `username` VARCHAR(60) NOT NULL,
  `email` VARCHAR(120) NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'petugas') NOT NULL DEFAULT 'petugas',
  `no_hp` VARCHAR(30) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: pelanggan (Master Data Pelanggan)
-- ------------------------------------------------------------
CREATE TABLE `pelanggan` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `idpel` VARCHAR(30) NOT NULL,
  `no_meter` VARCHAR(30) NULL,
  `nama` VARCHAR(150) NOT NULL,
  `provinsi_kode` VARCHAR(20) NULL,
  `provinsi_nama` VARCHAR(100) NULL,
  `kabupaten_kode` VARCHAR(20) NULL,
  `kabupaten_nama` VARCHAR(100) NULL,
  `kecamatan_kode` VARCHAR(20) NULL,
  `kecamatan_nama` VARCHAR(100) NULL,
  `desa_kode` VARCHAR(20) NULL,
  `desa_nama` VARCHAR(100) NULL,
  `alamat` TEXT NOT NULL,
  `tarif` VARCHAR(20) NOT NULL DEFAULT 'R1',
  `daya` INT UNSIGNED NOT NULL DEFAULT 900,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pelanggan_idpel` (`idpel`),
  KEY `idx_pelanggan_no_meter` (`no_meter`),
  KEY `idx_pelanggan_nama` (`nama`),
  KEY `idx_pelanggan_tarif` (`tarif`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: survei (Hasil Survei Lapangan)
-- ------------------------------------------------------------
CREATE TABLE `survei` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pelanggan_id` INT UNSIGNED NULL,
  `petugas_id` INT UNSIGNED NOT NULL,
  `is_new_customer` TINYINT(1) NOT NULL DEFAULT 0,
  `idpel` VARCHAR(30) NOT NULL,
  `no_meter` VARCHAR(30) NULL,
  `nama` VARCHAR(150) NOT NULL,
  `provinsi_kode` VARCHAR(20) NULL,
  `provinsi_nama` VARCHAR(100) NULL,
  `kabupaten_kode` VARCHAR(20) NULL,
  `kabupaten_nama` VARCHAR(100) NULL,
  `kecamatan_kode` VARCHAR(20) NULL,
  `kecamatan_nama` VARCHAR(100) NULL,
  `desa_kode` VARCHAR(20) NULL,
  `desa_nama` VARCHAR(100) NULL,
  `alamat` TEXT NOT NULL,
  `tarif` VARCHAR(20) NULL,
  `daya` INT UNSIGNED NULL,
  `latitude` DECIMAL(10, 7) NOT NULL,
  `longitude` DECIMAL(10, 7) NOT NULL,
  `akurasi_gps` DECIMAL(8, 2) NULL,
  `alamat_tikor` TEXT NULL,
  `foto_meter` VARCHAR(255) NULL,
  `foto_rumah` VARCHAR(255) NULL,
  `foto_tambahan` VARCHAR(255) NULL,
  `keterangan` TEXT NULL,
  `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `keterangan_admin` TEXT NULL,
  `verified_by` INT UNSIGNED NULL,
  `verified_at` DATETIME NULL,
  `client_uid` VARCHAR(64) NULL,
  `surveyed_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_survei_client_uid` (`client_uid`),
  KEY `idx_survei_idpel` (`idpel`),
  KEY `idx_survei_no_meter` (`no_meter`),
  KEY `idx_survei_petugas` (`petugas_id`),
  KEY `idx_survei_pelanggan` (`pelanggan_id`),
  KEY `idx_survei_surveyed_at` (`surveyed_at`),
  KEY `idx_survei_is_new` (`is_new_customer`),
  CONSTRAINT `fk_survei_pelanggan` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_survei_petugas` FOREIGN KEY (`petugas_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Sample Data: Users
-- Default passwords:
--   admin    -> admin123
--   petugas1 -> petugas123
--   petugas2 -> petugas123
-- ------------------------------------------------------------
INSERT INTO `users` (`nama`, `username`, `email`, `password`, `role`, `no_hp`, `is_active`) VALUES
('Administrator Utama', 'admin', 'admin@surveilapangan.id', '$2a$10$JA/o1iRJx/NO0SZli6nHt.nbeOPVq75kBeFoiySEIqpy92MK4o4.y', 'admin', '081234567890', 1),
('Budi Santoso', 'petugas1', 'budi@surveilapangan.id', '$2a$10$ExaUyzwGujcuVm61RVyLMOQyhs5MIpvJY6NCNgzAbFmzMHTRbGJyS', 'petugas', '082348382878', 1),
('Andi Pratama', 'petugas2', 'andi@surveilapangan.id', '$2a$10$ExaUyzwGujcuVm61RVyLMOQyhs5MIpvJY6NCNgzAbFmzMHTRbGJyS', 'petugas', '085211223344', 1);

-- ------------------------------------------------------------
-- Sample Data: Pelanggan (Master Database)
-- ------------------------------------------------------------
INSERT INTO `pelanggan` (`idpel`, `no_meter`, `nama`, `alamat`, `tarif`, `daya`) VALUES
('531001234501', '86123450001', 'Hendra Wijaya', 'Jl. Merdeka No. 12, Kel. Sukamaju', 'R1', 900),
('531001234502', '86123450002', 'Siti Aminah', 'Jl. Sudirman Blok B4 No. 7', 'R1M', 900),
('531001234503', '86123450003', 'Ahmad Fauzi', 'Jl. Diponegoro No. 45, RT 02/RW 05', 'R1', 1300),
('531001234504', '86123450004', 'Dewi Lestari', 'Perum Griya Asri Blok C2 No. 19', 'R1', 2200),
('531001234505', '86123450005', 'Rudi Hartono', 'Jl. Ahmad Yani No. 88', 'B1', 2200),
('531001234506', '86123450006', 'Nurhayati', 'Kampung Baru RT 04/RW 01', 'R1', 450),
('531001234507', '86123450007', 'Bambang Pamungkas', 'Jl. Kartini No. 31', 'R2', 3500),
('531001234508', '86123450008', 'Sri Wahyuni', 'Jl. Pahlawan No. 14', 'R1M', 900),
('531001234509', '86123450009', 'Eko Prasetyo', 'Perum Taman Indah Blok A1 No. 3', 'R1', 1300),
('531001234510', '86123450010', 'Toko Berkah Jaya', 'Jl. Pasar Baru No. 5', 'B2', 5500),
('531001234511', '86123450011', 'Yusuf Mansur', 'Jl. Melati No. 22, RT 01/RW 03', 'R1', 1300),
('531001234512', '86123450012', 'Ratna Sari', 'Jl. Kenanga No. 9', 'R1', 900),
('531001234513', '86123450013', 'Dedi Kurniawan', 'Dusun Harapan Mulya RT 03/RW 02', 'R1', 450),
('531001234514', '86123450014', 'Klinik Sehat Sentosa', 'Jl. Veteran No. 102', 'S2', 5500),
('531001234515', '86123450015', 'Agus Salim', 'Jl. Imam Bonjol No. 17', 'R1', 2200);

-- ------------------------------------------------------------
-- Sample Data: Survei (Initial Monitoring Data)
-- ------------------------------------------------------------
INSERT INTO `survei` (`pelanggan_id`, `petugas_id`, `is_new_customer`, `idpel`, `no_meter`, `nama`, `alamat`, `tarif`, `daya`, `latitude`, `longitude`, `akurasi_gps`, `keterangan`, `client_uid`, `surveyed_at`) VALUES
(1, 2, 0, '531001234501', '86123450001', 'Hendra Wijaya', 'Jl. Merdeka No. 12, Kel. Sukamaju', 'R1', 900, -6.2087634, 106.8455990, 8.50, 'Meteran terpasang rapi, kondisi segel baik.', 'seed-uid-001', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 2, 0, '531001234502', '86123450002', 'Siti Aminah', 'Jl. Sudirman Blok B4 No. 7', 'R1M', 900, -6.2115400, 106.8492100, 12.00, 'Rumah berpenghuni, angka stand meter terbaca jelas.', 'seed-uid-002', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(3, 3, 0, '531001234503', '86123450003', 'Ahmad Fauzi', 'Jl. Diponegoro No. 45, RT 02/RW 05', 'R1', 1300, -6.2149200, 106.8520400, 6.20, 'Kaca meteran agak buram namun masih terbaca.', 'seed-uid-003', DATE_SUB(NOW(), INTERVAL 5 HOUR)),
(NULL, 2, 1, '531009998801', '86129990001', 'Mulyono (Pelanggan Baru)', 'Jl. Lingkar Selatan No. 99, Kampung Sawah', 'R1', 1300, -6.2201500, 106.8551200, 10.40, 'Data belum ada di database master, diinput langsung di lapangan.', 'seed-uid-004', DATE_SUB(NOW(), INTERVAL 2 HOUR));
