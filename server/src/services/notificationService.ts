/**
 * Notification service (PLACEHOLDER).
 *
 * Abstracts email, SMS and push notifications behind a single internal
 * interface. In development (no NOTIFICATION_PROVIDER env var) all sends are
 * logged to the console and persisted to the `notifications` table so the
 * in-app notification feed works. Drop real SMTP / SMS / push credentials to
 * switch to production delivery.
 */

import crypto from "node:crypto";
import { db } from "../db/index.js";
import { notifications, rentals, users, assets } from "../db/schema.js";
import { eq } from "drizzle-orm";

const PROVIDER = process.env.NOTIFICATION_PROVIDER ?? "";

export type NotificationChannel = "email" | "sms" | "push";

export type TemplateKey =
  | "rental_created"
  | "legal_pending"
  | "payment_received"
  | "rental_delivered"
  | "rental_returned"
  | "rental_closed"
  | "dispute_opened"
  | "dispute_resolved"
  | "asset_approved"
  | "asset_rejected"
  | "sanad_issued"
  | "sanad_executed"
  | "payout_released";

export interface NotificationPayload {
  userId: number;
  channel: NotificationChannel;
  templateKey: TemplateKey;
  vars: Record<string, string>;
  subject?: string;
}

interface SendResult {
  sent: boolean;
  channel: NotificationChannel;
  messageId: string;
}

const TEMPLATE_SUBJECTS: Record<TemplateKey, string> = {
  rental_created: "Your rental request has been created",
  legal_pending: "Legal commitment awaiting your signature",
  payment_received: "Payment confirmed",
  rental_delivered: "Your rental has been delivered",
  rental_returned: "Return received — inspection in progress",
  rental_closed: "Rental closed",
  dispute_opened: "A dispute has been opened",
  dispute_resolved: "Dispute resolved",
  asset_approved: "Your asset has been approved",
  asset_rejected: "Asset submission update",
  sanad_issued: "Sanad (promissory note) issued",
  sanad_executed: "Sanad under execution",
  payout_released: "Owner payout released",
};

function renderBody(templateKey: TemplateKey, vars: Record<string, string>): string {
  const pairs = Object.entries(vars)
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");
  return `[${templateKey}] ${pairs}`;
}

export async function sendNotification(payload: NotificationPayload): Promise<SendResult> {
  const messageId = `${PROVIDER || "dev"}-${crypto.randomBytes(8).toString("hex")}`;
  const subject = payload.subject ?? TEMPLATE_SUBJECTS[payload.templateKey] ?? payload.templateKey;
  const bodyPreview = renderBody(payload.templateKey, payload.vars).slice(0, 500);

  try {
    await db.insert(notifications).values({
      userId: payload.userId,
      channel: payload.channel,
      templateKey: payload.templateKey,
      subject,
      bodyPreview,
      status: "sent",
      sentAt: new Date(),
    });
  } catch (err) {
    console.error("[notification] db insert failed:", err);
  }

  if (!PROVIDER) {
    console.log(
      `[notification:dev] ${payload.channel} → user ${payload.userId} | ${payload.templateKey} | ${subject}`
    );
    return { sent: true, channel: payload.channel, messageId };
  }

  // Production: dispatch to real provider here.
  throw new Error("Notification production client not configured");
}

/**
 * Fire-and-forget convenience: look up a rental and notify the relevant
 * parties. Swallows errors so it never breaks the calling route.
 */
export async function notifyRentalEvent(
  rentalId: number,
  event: TemplateKey,
  extraVars?: Record<string, string>
): Promise<void> {
  try {
    const [rental] = await db.select().from(rentals).where(eq(rentals.id, rentalId)).limit(1);
    if (!rental) return;

    const [renter] = await db.select().from(users).where(eq(users.id, rental.renterId)).limit(1);
    const [owner] = await db.select().from(users).where(eq(users.id, rental.ownerId)).limit(1);
    const [asset] = await db.select().from(assets).where(eq(assets.id, rental.assetId)).limit(1);

    const baseVars: Record<string, string> = {
      rentalReference: rental.reference,
      assetTitle: asset?.title ?? `Asset #${rental.assetId}`,
      ...extraVars,
    };

    const renterEvents: TemplateKey[] = [
      "rental_created",
      "legal_pending",
      "payment_received",
      "rental_delivered",
      "rental_returned",
      "rental_closed",
      "dispute_opened",
      "dispute_resolved",
      "sanad_issued",
      "sanad_executed",
    ];

    const ownerEvents: TemplateKey[] = [
      "rental_closed",
      "payout_released",
      "dispute_opened",
      "dispute_resolved",
    ];

    if (renter && renterEvents.includes(event)) {
      await sendNotification({
        userId: renter.id,
        channel: "email",
        templateKey: event,
        vars: { ...baseVars, renterName: renter.fullName },
      });
    }

    if (owner && ownerEvents.includes(event)) {
      await sendNotification({
        userId: owner.id,
        channel: "email",
        templateKey: event,
        vars: { ...baseVars, ownerName: owner.fullName },
      });
    }
  } catch (err) {
    console.error("[notification] notifyRentalEvent failed:", err);
  }
}
