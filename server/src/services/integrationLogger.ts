import { db } from "../db/index.js";
import { integrationEvents } from "../db/schema.js";

export async function logIntegrationEvent(
  provider: string,
  eventType: string,
  referenceId: string | undefined,
  payload: Record<string, unknown>
): Promise<void> {
  try {
    await db.insert(integrationEvents).values({
      provider,
      eventType,
      referenceId: referenceId ?? null,
      payloadJson: payload,
      processed: true,
      processedAt: new Date(),
    });
  } catch {
    console.error(`[integrationLogger] Failed to log ${provider}/${eventType}`);
  }
}
