import type { FunnelEvent } from "@/lib/funnel";

export const FUNNEL_RETENTION_DAYS = 180;

export class FunnelStoreUnavailableError extends Error {
  constructor() {
    super("Funnel event storage is unavailable");
    this.name = "FunnelStoreUnavailableError";
  }
}

export async function saveFunnelEvent(
  event: FunnelEvent,
  database?: D1Database,
): Promise<boolean> {
  if (!database) throw new FunnelStoreUnavailableError();

  const insert = database.prepare(
    `INSERT OR IGNORE INTO funnel_events (
      event_id,
      schema_version,
      event_name,
      funnel_stage,
      occurred_at,
      received_at,
      placement,
      asset_id,
      asset_version,
      experiment_id,
      experiment_variant,
      destination,
      landing_path,
      referrer_host,
      referral_type,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      utm_term
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      event.event_id,
      event.schema_version,
      event.event_name,
      event.funnel_stage,
      Date.parse(event.occurred_at),
      Date.now(),
      event.placement,
      event.asset_id,
      event.asset_version,
      event.experiment_id,
      event.experiment_variant,
      event.destination,
      event.attribution.landing_path,
      event.attribution.referrer_host ?? null,
      event.attribution.referral_type,
      event.attribution.utm_source ?? null,
      event.attribution.utm_medium ?? null,
      event.attribution.utm_campaign ?? null,
      event.attribution.utm_content ?? null,
      event.attribution.utm_term ?? null,
    );
  const removeExpired = database
    .prepare("DELETE FROM funnel_events WHERE received_at < ?")
    .bind(Date.now() - FUNNEL_RETENTION_DAYS * 24 * 60 * 60 * 1_000);

  const results = await database.batch([removeExpired, insert]);
  const [cleanupResult, insertResult] = results as Array<
    | { success?: boolean; meta?: { changes?: number } }
    | undefined
  >;
  if (cleanupResult?.success !== true || insertResult?.success !== true) {
    throw new FunnelStoreUnavailableError();
  }
  return Number(insertResult?.meta?.changes ?? 0) > 0;
}
