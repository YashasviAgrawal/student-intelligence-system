CREATE TABLE `plan_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`subject_id` text,
	`chapter_id` text,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`minutes` integer DEFAULT 30 NOT NULL,
	`day` integer NOT NULL,
	`priority` integer DEFAULT 2 NOT NULL,
	`reason` text DEFAULT '' NOT NULL,
	`added_by` text,
	`done_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`plan_id`) REFERENCES `weekly_plans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`chapter_id`) REFERENCES `chapters`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`added_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `plan_tasks_plan_idx` ON `plan_tasks` (`plan_id`,`day`);--> statement-breakpoint
CREATE TABLE `weekly_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`week_start` text NOT NULL,
	`focus` text NOT NULL,
	`budget_minutes` integer NOT NULL,
	`targets` text NOT NULL,
	`recommendations` text NOT NULL,
	`mentor_note` text,
	`mentor_reviewed_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plan_student_week_uq` ON `weekly_plans` (`student_id`,`week_start`);