import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const funnelEvents = sqliteTable(
  "funnel_events",
  {
    eventId: text("event_id").primaryKey(),
    schemaVersion: text("schema_version").notNull(),
    eventName: text("event_name").notNull(),
    funnelStage: text("funnel_stage").notNull(),
    occurredAt: integer("occurred_at", { mode: "timestamp_ms" }).notNull(),
    receivedAt: integer("received_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    placement: text("placement").notNull(),
    assetId: text("asset_id"),
    assetVersion: text("asset_version").notNull(),
    experimentId: text("experiment_id").notNull(),
    experimentVariant: text("experiment_variant").notNull(),
    destination: text("destination").notNull(),
    landingPath: text("landing_path").notNull(),
    referrerHost: text("referrer_host"),
    referralType: text("referral_type").notNull(),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    utmTerm: text("utm_term"),
  },
  (table) => [
    index("funnel_events_name_time_idx").on(
      table.eventName,
      table.occurredAt,
    ),
    index("funnel_events_campaign_time_idx").on(
      table.utmCampaign,
      table.occurredAt,
    ),
    index("funnel_events_placement_time_idx").on(
      table.placement,
      table.occurredAt,
    ),
    index("funnel_events_received_time_idx").on(table.receivedAt),
  ],
);
