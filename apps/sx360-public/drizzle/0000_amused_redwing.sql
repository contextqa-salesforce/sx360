CREATE TABLE `funnel_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`schema_version` text NOT NULL,
	`event_name` text NOT NULL,
	`funnel_stage` text NOT NULL,
	`occurred_at` integer NOT NULL,
	`received_at` integer NOT NULL,
	`placement` text NOT NULL,
	`asset_id` text,
	`asset_version` text NOT NULL,
	`experiment_id` text NOT NULL,
	`experiment_variant` text NOT NULL,
	`destination` text NOT NULL,
	`landing_path` text NOT NULL,
	`referrer_host` text,
	`referral_type` text NOT NULL,
	`utm_source` text,
	`utm_medium` text,
	`utm_campaign` text,
	`utm_content` text,
	`utm_term` text
);
--> statement-breakpoint
CREATE INDEX `funnel_events_name_time_idx` ON `funnel_events` (`event_name`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `funnel_events_campaign_time_idx` ON `funnel_events` (`utm_campaign`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `funnel_events_placement_time_idx` ON `funnel_events` (`placement`,`occurred_at`);