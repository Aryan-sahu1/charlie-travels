-- Local MySQL/MariaDB schema. Existing data is never dropped.
CREATE DATABASE IF NOT EXISTS charlie
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE charlie;

CREATE TABLE IF NOT EXISTS blog (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  excerpt TEXT NULL,
  content LONGTEXT NOT NULL,
  featured_image VARCHAR(500) NULL,
  image_alt VARCHAR(255) NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_blog_slug (slug),
  KEY idx_blog_status_published (status, published_at, id),
  KEY idx_blog_updated (updated_at, id),
  CONSTRAINT chk_blog_title CHECK (CHAR_LENGTH(TRIM(title)) > 0),
  CONSTRAINT chk_blog_slug CHECK (slug REGEXP '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT chk_blog_published CHECK (status <> 'published' OR published_at IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seo_management (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  blog_id INT UNSIGNED NULL,
  page_path VARCHAR(255) COLLATE utf8mb4_bin NULL,
  meta_title VARCHAR(255) NULL,
  meta_description TEXT NULL,
  canonical_url VARCHAR(500) NULL,
  og_title VARCHAR(255) NULL,
  og_description TEXT NULL,
  og_image VARCHAR(500) NULL,
  no_index BOOLEAN NOT NULL DEFAULT FALSE,
  no_follow BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_seo_blog (blog_id),
  UNIQUE KEY uq_seo_page (page_path),
  CONSTRAINT fk_seo_blog FOREIGN KEY (blog_id) REFERENCES blog(id) ON DELETE CASCADE,
  CONSTRAINT chk_seo_target CHECK (
    (blog_id IS NOT NULL AND page_path IS NULL) OR
    (blog_id IS NULL AND page_path IS NOT NULL AND LEFT(page_path, 1) = '/' AND page_path = TRIM(page_path))
  ),
  CONSTRAINT chk_seo_no_index CHECK (no_index IN (0, 1)),
  CONSTRAINT chk_seo_no_follow CHECK (no_follow IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
