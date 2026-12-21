CREATE TABLE IF NOT EXISTS pages (
 code CHAR(3) PRIMARY KEY, slug_tr VARCHAR(155) UNIQUE, slug_en VARCHAR(155) UNIQUE,
 content JSON NOT NULL, revision INT NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS categories (
 id TINYINT UNSIGNED PRIMARY KEY, code CHAR(3) UNIQUE NOT NULL, group_id TINYINT NOT NULL,
 name_tr VARCHAR(150), name_en VARCHAR(150), FOREIGN KEY(code) REFERENCES pages(code)
);
CREATE TABLE IF NOT EXISTS brands (
 id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) UNIQUE NOT NULL, published BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS category_brands (
 category_id TINYINT UNSIGNED, brand_id INT, approved BOOLEAN NOT NULL DEFAULT FALSE,
 PRIMARY KEY(category_id,brand_id), FOREIGN KEY(category_id) REFERENCES categories(id), FOREIGN KEY(brand_id) REFERENCES brands(id)
);
CREATE TABLE IF NOT EXISTS staff (
 id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(120) NOT NULL UNIQUE, credential VARCHAR(255) NOT NULL,
 role ENUM('admin','sales','editor') NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, otp VARCHAR(128), last_step BIGINT DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
 digest CHAR(64) PRIMARY KEY, staff_id INT NOT NULL, expires_at DATETIME NOT NULL, INDEX(expires_at), FOREIGN KEY(staff_id) REFERENCES staff(id)
);
CREATE TABLE IF NOT EXISTS enquiries (
 ref CHAR(25) PRIMARY KEY, request_key CHAR(36) NOT NULL UNIQUE, fingerprint CHAR(64) NOT NULL,
 kind ENUM('quote','wholesale','catalogue') NOT NULL, queue ENUM('domestic','export','catalogue') NOT NULL,
 locale CHAR(2) NOT NULL, details JSON NOT NULL, category_id TINYINT UNSIGNED, notice VARCHAR(50) NOT NULL,
 state VARCHAR(24) NOT NULL DEFAULT 'new', owner_id INT, created_at DATETIME(3) NOT NULL, first_reply DATETIME(3),
 warn_at DATETIME, due_at DATETIME, revision INT NOT NULL DEFAULT 1, INDEX(queue,state,created_at), INDEX(created_at),
 FOREIGN KEY(owner_id) REFERENCES staff(id), FOREIGN KEY(category_id) REFERENCES categories(id)
);
CREATE TABLE IF NOT EXISTS attachments (
 ref CHAR(25) PRIMARY KEY, filename VARCHAR(200) NOT NULL, scan ENUM('pending','clean','rejected') NOT NULL DEFAULT 'pending',
 payload MEDIUMBLOB NOT NULL, INDEX(scan), FOREIGN KEY(ref) REFERENCES enquiries(ref)
);
CREATE TABLE IF NOT EXISTS outbox (
 id INT AUTO_INCREMENT PRIMARY KEY, ref CHAR(25) NOT NULL, event VARCHAR(25) NOT NULL, attempts INT NOT NULL DEFAULT 0,
 available DATETIME NOT NULL, delivered DATETIME, UNIQUE(ref,event), INDEX(delivered,available),
 FOREIGN KEY(ref) REFERENCES enquiries(ref)
);
CREATE TABLE IF NOT EXISTS audit (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, staff_id INT, action VARCHAR(64) NOT NULL, target VARCHAR(100) NOT NULL,
 at_time DATETIME(3) NOT NULL, details JSON, FOREIGN KEY(staff_id) REFERENCES staff(id)
);
CREATE TABLE IF NOT EXISTS throttles (
 bucket CHAR(64) PRIMARY KEY, hits INT NOT NULL, expires_at DATETIME NOT NULL, INDEX(expires_at)
);
CREATE TABLE IF NOT EXISTS page_versions (
 code CHAR(3), revision INT, content JSON NOT NULL, author INT, created_at DATETIME NOT NULL,
 PRIMARY KEY(code,revision), FOREIGN KEY(code) REFERENCES pages(code), FOREIGN KEY(author) REFERENCES staff(id)
);
