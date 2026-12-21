CREATE TABLE `attachments` (
	`ref` char(25) NOT NULL,
	`filename` varchar(200) NOT NULL,
	`scan` enum('pending','clean','rejected') NOT NULL DEFAULT 'pending',
	`payload` mediumblob NOT NULL,
	CONSTRAINT `attachments_ref` PRIMARY KEY(`ref`)
);
--> statement-breakpoint
CREATE TABLE `audit` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`staff_id` int,
	`action` varchar(64) NOT NULL,
	`target` varchar(100) NOT NULL,
	`at_time` datetime(3) NOT NULL,
	`details` json,
	CONSTRAINT `audit_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `brands` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`published` boolean NOT NULL DEFAULT false,
	CONSTRAINT `brands_id` PRIMARY KEY(`id`),
	CONSTRAINT `name` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` tinyint unsigned NOT NULL,
	`code` char(3) NOT NULL,
	`group_id` tinyint NOT NULL,
	`name_tr` varchar(150),
	`name_en` varchar(150),
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `code` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `category_brands` (
	`category_id` tinyint unsigned NOT NULL,
	`brand_id` int NOT NULL,
	`approved` boolean NOT NULL DEFAULT false,
	CONSTRAINT `category_brands_category_id_brand_id_pk` PRIMARY KEY(`category_id`,`brand_id`)
);
--> statement-breakpoint
CREATE TABLE `enquiries` (
	`ref` char(25) NOT NULL,
	`request_key` char(36) NOT NULL,
	`fingerprint` char(64) NOT NULL,
	`kind` enum('quote','wholesale','catalogue') NOT NULL,
	`queue` enum('domestic','export','catalogue') NOT NULL,
	`locale` char(2) NOT NULL,
	`details` json NOT NULL,
	`category_id` tinyint unsigned,
	`notice` varchar(50) NOT NULL,
	`state` varchar(24) NOT NULL DEFAULT 'new',
	`owner_id` int,
	`created_at` datetime(3) NOT NULL,
	`first_reply` datetime(3),
	`warn_at` datetime,
	`due_at` datetime,
	`revision` int NOT NULL DEFAULT 1,
	CONSTRAINT `enquiries_ref` PRIMARY KEY(`ref`),
	CONSTRAINT `request_key` UNIQUE(`request_key`)
);
--> statement-breakpoint
CREATE TABLE `outbox` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ref` char(25) NOT NULL,
	`event` varchar(25) NOT NULL,
	`attempts` int NOT NULL DEFAULT 0,
	`available` datetime NOT NULL,
	`delivered` datetime,
	CONSTRAINT `outbox_id` PRIMARY KEY(`id`),
	CONSTRAINT `ref` UNIQUE(`ref`,`event`)
);
--> statement-breakpoint
CREATE TABLE `page_versions` (
	`code` char(3) NOT NULL,
	`revision` int NOT NULL,
	`content` json NOT NULL,
	`author` int,
	`created_at` datetime NOT NULL,
	CONSTRAINT `page_versions_code_revision_pk` PRIMARY KEY(`code`,`revision`)
);
--> statement-breakpoint
CREATE TABLE `pages` (
	`code` char(3) NOT NULL,
	`slug_tr` varchar(155),
	`slug_en` varchar(155),
	`content` json NOT NULL,
	`revision` int NOT NULL DEFAULT 1,
	CONSTRAINT `pages_code` PRIMARY KEY(`code`),
	CONSTRAINT `slug_tr` UNIQUE(`slug_tr`),
	CONSTRAINT `slug_en` UNIQUE(`slug_en`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`digest` char(64) NOT NULL,
	`staff_id` int NOT NULL,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `sessions_digest` PRIMARY KEY(`digest`)
);
--> statement-breakpoint
CREATE TABLE `staff` (
	`id` int AUTO_INCREMENT NOT NULL,
	`username` varchar(120) NOT NULL,
	`credential` varchar(255) NOT NULL,
	`role` enum('admin','sales','editor') NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`otp` varchar(128),
	`last_step` bigint DEFAULT 0,
	CONSTRAINT `staff_id` PRIMARY KEY(`id`),
	CONSTRAINT `username` UNIQUE(`username`)
);
--> statement-breakpoint
CREATE TABLE `throttles` (
	`bucket` char(64) NOT NULL,
	`hits` int NOT NULL,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `throttles_bucket` PRIMARY KEY(`bucket`)
);
--> statement-breakpoint
ALTER TABLE `attachments` ADD CONSTRAINT `attachments_ibfk_1` FOREIGN KEY (`ref`) REFERENCES `enquiries`(`ref`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audit` ADD CONSTRAINT `audit_ibfk_1` FOREIGN KEY (`staff_id`) REFERENCES `staff`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `categories` ADD CONSTRAINT `categories_ibfk_1` FOREIGN KEY (`code`) REFERENCES `pages`(`code`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `category_brands` ADD CONSTRAINT `category_brands_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `category_brands` ADD CONSTRAINT `category_brands_ibfk_2` FOREIGN KEY (`brand_id`) REFERENCES `brands`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `enquiries` ADD CONSTRAINT `enquiries_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `enquiries` ADD CONSTRAINT `enquiries_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `staff`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `outbox` ADD CONSTRAINT `outbox_ibfk_1` FOREIGN KEY (`ref`) REFERENCES `enquiries`(`ref`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `page_versions` ADD CONSTRAINT `page_versions_ibfk_1` FOREIGN KEY (`code`) REFERENCES `pages`(`code`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `page_versions` ADD CONSTRAINT `page_versions_ibfk_2` FOREIGN KEY (`author`) REFERENCES `staff`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`staff_id`) REFERENCES `staff`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `scan` ON `attachments` (`scan`);--> statement-breakpoint
CREATE INDEX `queue` ON `enquiries` (`queue`,`state`,`created_at`);--> statement-breakpoint
CREATE INDEX `created_at` ON `enquiries` (`created_at`);--> statement-breakpoint
CREATE INDEX `delivered` ON `outbox` (`delivered`,`available`);--> statement-breakpoint
CREATE INDEX `expires_at` ON `sessions` (`expires_at`);--> statement-breakpoint
CREATE INDEX `expires_at` ON `throttles` (`expires_at`);