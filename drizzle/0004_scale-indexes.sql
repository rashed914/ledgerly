CREATE TABLE `rate_limit` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`count` integer NOT NULL,
	`last_request` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rate_limit_key_unique` ON `rate_limit` (`key`);--> statement-breakpoint
DROP INDEX `category_user_name_type_uq`;--> statement-breakpoint
CREATE UNIQUE INDEX `category_user_type_name_uq` ON `category` (`user_id`,`type`,`name`);--> statement-breakpoint
DROP INDEX `transaction_user_date_idx`;--> statement-breakpoint
DROP INDEX `transaction_user_category_idx`;--> statement-breakpoint
CREATE INDEX `transaction_user_date_idx` ON `transaction` (`user_id`,`date`,`created_at`);--> statement-breakpoint
CREATE INDEX `transaction_user_category_idx` ON `transaction` (`user_id`,`category_id`,`date`,`created_at`);--> statement-breakpoint
CREATE INDEX `session_expires_at_idx` ON `session` (`expires_at`);--> statement-breakpoint
CREATE INDEX `verification_expires_at_idx` ON `verification` (`expires_at`);