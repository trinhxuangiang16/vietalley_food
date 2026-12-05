-- ============================================================================
-- VietAlley Food (HTX Sinh Ke Vinh Thuan) - MySQL 8.4 Schema
-- Target Server: movie-booking-db-server.mysql.database.azure.com
-- Database: vietalley_food (co lap hoan toan voi 2 du an cu tren cung server)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS vietalley_food
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE vietalley_food;

-- 1. Nguoi dung (bat buoc dang nhap de mua hang)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  address TEXT NOT NULL,
  default_phone VARCHAR(30) NULL,
  fb_psid VARCHAR(128) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_fb_psid (fb_psid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Don hang (khoa cung is_locked = 1 sau khi da thanh toan -> khong CRUD)
CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_code BIGINT UNSIGNED NOT NULL COMMENT 'Ma so nguyen duong dung cho PayOS orderCode',
  display_code VARCHAR(32) NOT NULL COMMENT 'VD: VAF202612050001',
  user_id BIGINT UNSIGNED NOT NULL,
  recipient_name VARCHAR(150) NOT NULL,
  recipient_phone VARCHAR(30) NOT NULL,
  shipping_address TEXT NOT NULL,
  shipping_method ENUM('cod_courier', 'phuong_trang') NOT NULL DEFAULT 'cod_courier',
  edition_id VARCHAR(64) NOT NULL,
  flavor_id ENUM('natural', 'savory') NOT NULL,
  dryness_id ENUM('standard', 'extra_dry') NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Moi don vi = 1 hop 500g kem goi an thu',
  unit_price_vnd INT UNSIGNED NOT NULL,
  total_amount_vnd INT UNSIGNED NOT NULL,
  payment_mode ENUM('DEPOSIT_100K', 'DEPOSIT_50PCT', 'FULL_100') NOT NULL,
  required_pay_vnd INT UNSIGNED NOT NULL,
  paid_amount_vnd INT UNSIGNED NOT NULL DEFAULT 0,
  cod_remaining_vnd INT UNSIGNED NOT NULL DEFAULT 0,
  payment_status ENUM('PENDING', 'PARTIAL_PAYMENT', 'DEPOSIT_PAID', 'PAID_FULL', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  fulfillment_status ENUM('AWAITING_PAYMENT', 'MAKING_BATCH', 'HANDED_TO_CARRIER', 'DELIVERED') NOT NULL DEFAULT 'AWAITING_PAYMENT',
  is_locked TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = Da ghi nhan thanh toan, khoa cung CRUD phia khach',
  payos_checkout_url TEXT NULL,
  payos_qr_code TEXT NULL,
  payos_payment_link_id VARCHAR(128) NULL,
  fb_psid VARCHAR(128) NULL COMMENT 'PSID tu Messenger de bao thanh toan thanh cong nguoc lai FB',
  utm_source VARCHAR(64) NULL,
  utm_campaign VARCHAR(100) NULL,
  customer_note TEXT NULL,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_order_code (order_code),
  UNIQUE KEY uq_orders_display_code (display_code),
  KEY idx_orders_user_created (user_id, created_at DESC),
  KEY idx_orders_payment_status (payment_status),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Lich su giao dich thanh toan (chi ghi them, khong sua/xoa - Immutable Ledger)
CREATE TABLE IF NOT EXISTS payment_transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  gateway ENUM('payos', 'sepay') NOT NULL DEFAULT 'payos',
  gateway_reference VARCHAR(128) NOT NULL,
  amount_vnd INT UNSIGNED NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'VND',
  counter_account_name VARCHAR(150) NULL,
  counter_account_number VARCHAR(64) NULL,
  raw_payload JSON NOT NULL,
  verified_signature TINYINT(1) NOT NULL DEFAULT 1,
  fe_notified TINYINT(1) NOT NULL DEFAULT 1,
  fb_notified TINYINT(1) NOT NULL DEFAULT 0,
  email_notified TINYINT(1) NOT NULL DEFAULT 0,
  telegram_notified TINYINT(1) NOT NULL DEFAULT 0,
  received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tx_gateway_ref (gateway, gateway_reference),
  KEY idx_tx_order (order_id),
  CONSTRAINT fk_tx_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Phien tu van AI Facebook Messenger
CREATE TABLE IF NOT EXISTS messenger_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  fb_psid VARCHAR(128) NOT NULL,
  handoff_to_human TINYINT(1) NOT NULL DEFAULT 0,
  handoff_reason VARCHAR(255) NULL,
  messages_json JSON NOT NULL,
  last_message_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_messenger_psid (fb_psid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Lo noi dung hang tuan (Bat buoc PENDING_APPROVAL truoc khi auto-post)
CREATE TABLE IF NOT EXISTS content_batches (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_code VARCHAR(64) NOT NULL,
  brand_channel VARCHAR(64) NOT NULL DEFAULT 'food_vn',
  status ENUM('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'COMPLETED') NOT NULL DEFAULT 'PENDING_APPROVAL',
  linter_passed TINYINT(1) NOT NULL DEFAULT 0,
  summary_text TEXT NULL,
  approved_by VARCHAR(100) NULL,
  approved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_batches_code (batch_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Cac bai dang / kich ban theo 3 khung gio vang
CREATE TABLE IF NOT EXISTS content_posts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_id BIGINT UNSIGNED NOT NULL,
  channel ENUM(
    'fb_page', 'ig_reels', 'yt_shorts', 'threads', 'pinterest',
    'tiktok_mobile', 'fb_group_mobile', 'zalo_mobile', 'story_mobile'
  ) NOT NULL,
  delivery_mode ENUM('auto_api', 'telegram_mobile') NOT NULL,
  audience_segment ENUM('retail_family', 'tet_gift', 'b2b_preorder') NOT NULL,
  format_type ENUM('video_9_16', 'image_carousel', 'status_group', 'story') NOT NULL,
  scheduled_at DATETIME NOT NULL,
  title VARCHAR(255) NULL,
  body_text TEXT NOT NULL,
  first_comment_text TEXT NULL COMMENT 'Dung cho FB Fanpage de tu comment link UTM',
  media_url TEXT NULL,
  target_group_urls JSON NULL COMMENT 'Danh sach link group FB / nhom Zalo cho telegram_mobile',
  utm_campaign VARCHAR(100) NULL,
  status ENUM('QUEUED', 'PUBLISHED', 'SENT_TO_TELEGRAM', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'QUEUED',
  external_post_id VARCHAR(191) NULL,
  error_message TEXT NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_posts_schedule (status, scheduled_at),
  CONSTRAINT fk_posts_batch FOREIGN KEY (batch_id) REFERENCES content_batches (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Danh sach B2B Pre-order Qua Tet (Email + Zalo 1-cham)
CREATE TABLE IF NOT EXISTS b2b_leads (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_id BIGINT UNSIGNED NULL,
  company_name VARCHAR(200) NOT NULL,
  segment ENUM('corporate_hr', 'union', 'gift_hamper', 'restaurant') NOT NULL DEFAULT 'corporate_hr',
  province_city VARCHAR(100) NULL,
  public_email VARCHAR(191) NULL,
  public_zalo_phone VARCHAR(30) NULL,
  source_url TEXT NULL,
  personalized_subject VARCHAR(150) NULL,
  personalized_email_body TEXT NULL,
  personalized_zalo_message TEXT NULL,
  email_status ENUM('PENDING', 'QUEUED', 'SENT', 'OPENED', 'CLICKED', 'REPLIED', 'UNSUBSCRIBED', 'FAILED') NOT NULL DEFAULT 'PENDING',
  zalo_status ENUM('PENDING', 'SENT_TO_TELEGRAM', 'CONTACTED') NOT NULL DEFAULT 'PENDING',
  unsubscribe_token VARCHAR(64) NOT NULL,
  sent_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_b2b_unsub_token (unsubscribe_token),
  KEY idx_b2b_email (public_email),
  KEY idx_b2b_status (email_status, zalo_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Danh sach chan email vinh vien (Tuan thu Nghi dinh 91/2020/ND-CP)
CREATE TABLE IF NOT EXISTS email_suppression_list (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(191) NOT NULL,
  reason VARCHAR(120) NOT NULL DEFAULT 'user_unsubscribed',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_suppressed_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Yeu cau dat truoc Qua Tet Doanh nghiep tu trang /qua-tet-doanh-nghiep
CREATE TABLE IF NOT EXISTS b2b_inquiries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_name VARCHAR(200) NOT NULL,
  contact_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(191) NULL,
  estimated_boxes INT UNSIGNED NOT NULL,
  target_delivery_date DATE NULL,
  flavor_preference VARCHAR(100) NULL,
  note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Xu huong tim kiem & mua vu hang ngay (07:00 Azure VPS)
CREATE TABLE IF NOT EXISTS daily_trends (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  trend_date DATE NOT NULL,
  days_to_tet INT NOT NULL,
  season_phase VARCHAR(64) NOT NULL,
  keywords_json JSON NOT NULL,
  headlines_json JSON NOT NULL,
  summary_note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_trends_date (trend_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Du lieu phan tich hieu qua thuc te theo ngay (23:00 Azure VPS)
CREATE TABLE IF NOT EXISTS analytics_daily (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  metric_date DATE NOT NULL,
  channel VARCHAR(64) NOT NULL,
  utm_campaign VARCHAR(100) NOT NULL DEFAULT 'general',
  clicks INT UNSIGNED NOT NULL DEFAULT 0,
  orders_created INT UNSIGNED NOT NULL DEFAULT 0,
  orders_paid INT UNSIGNED NOT NULL DEFAULT 0,
  revenue_vnd BIGINT UNSIGNED NOT NULL DEFAULT 0,
  email_sent INT UNSIGNED NOT NULL DEFAULT 0,
  email_opened INT UNSIGNED NOT NULL DEFAULT 0,
  email_clicked INT UNSIGNED NOT NULL DEFAULT 0,
  social_views INT UNSIGNED NOT NULL DEFAULT 0,
  social_engagements INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_analytics_day_channel (metric_date, channel, utm_campaign)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Ghi nhan click link UTM tu cac kenh social/email
CREATE TABLE IF NOT EXISTS utm_clicks (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  utm_source VARCHAR(64) NOT NULL,
  utm_campaign VARCHAR(100) NOT NULL DEFAULT 'general',
  utm_content VARCHAR(120) NULL,
  landing_path VARCHAR(255) NOT NULL DEFAULT '/',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_utm_created (created_at, utm_source)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
