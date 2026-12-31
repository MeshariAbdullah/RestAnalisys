import { db } from "../db/index.js";
import { notifications, users } from "../db/schema.js";
import { eq, and, desc } from "drizzle-orm";

export type NotificationType =
  | "rental_created"
  | "rental_signed"
  | "rental_paid"
  | "rental_delivered"
  | "rental_returned"
  | "rental_closed"
  | "rental_cancelled"
  | "rental_overdue"
  | "asset_approved"
  | "asset_rejected"
  | "inspection_complete"
  | "payout_released"
  | "dispute_opened"
  | "dispute_resolved"
  | "sanad_issued"
  | "sanad_execution";

export interface NotifyInput {
  userId: number;
  type: NotificationType;
  title: string;
  body: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
  channel?: "in_app" | "email" | "sms";
}

export async function sendNotification(input: NotifyInput): Promise<void> {
  try {
    await db.insert(notifications).values({
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      channel: input.channel ?? "in_app",
      relatedEntityType: input.relatedEntityType ?? null,
      relatedEntityId: input.relatedEntityId ?? null,
    });
  } catch (err) {
    console.error("[notification] write failed:", err);
  }
}

export async function getUserNotifications(
  userId: number,
  opts: { limit?: number; unreadOnly?: boolean } = {}
) {
  const limit = opts.limit ?? 50;
  const conditions = [eq(notifications.userId, userId)];
  if (opts.unreadOnly) conditions.push(eq(notifications.readAt, null as any));

  return db
    .select()
    .from(notifications)
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function markNotificationRead(notificationId: number, userId: number): Promise<boolean> {
  const result = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId)
      )
    )
    .returning({ id: notifications.id });
  return result.length > 0;
}

export async function markAllRead(userId: number): Promise<number> {
  const result = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.readAt, null as any)
      )
    )
    .returning({ id: notifications.id });
  return result.length;
}
