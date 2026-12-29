CREATE TABLE `catalogue_images` (
	`id` char(36) NOT NULL,
	`payload` mediumblob NOT NULL,
	CONSTRAINT `catalogue_images_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `brands` ADD `logo` varchar(180);--> statement-breakpoint
ALTER TABLE `brands` ADD `description_tr` varchar(1500);--> statement-breakpoint
ALTER TABLE `brands` ADD `description_en` varchar(1500);--> statement-breakpoint
ALTER TABLE `brands` ADD `sort_order` int DEFAULT 1000 NOT NULL;--> statement-breakpoint
ALTER TABLE `brands` ADD `revision` int DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `description_tr` varchar(1500);--> statement-breakpoint
ALTER TABLE `products` ADD `description_en` varchar(1500);--> statement-breakpoint
ALTER TABLE `products` ADD `revision` int DEFAULT 1 NOT NULL;--> statement-breakpoint
CREATE INDEX `audit_target` ON `audit` (`target`,`at_time`);