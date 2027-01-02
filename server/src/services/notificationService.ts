import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";
import { and, desc, eq, isNull, sql } from "drizzle-orm";

type NotificationCategory =
  | "rental_created"
  | "rental_signed"
  | "rental_paid"
  | "rental_fulfilled"
  | "rental_delivered"
  | "rental_returned"
  | "rental_closed"
  | "rental_cancelled"
  | "asset_approved"
  | "asset_rejected"
  | "asset_listed"
  | "inspection_complete"
  | "valuation_response"
  | "payment_captured"
  | "payment_failed"
  | "payout_sent"
  | "dispute_opened"
  | "dispute_resolved"
  | "sanad_issued"
  | "enforcement_started"
  | "user_blocked";

interface NotifyInput {
  userId: number;
  title: string;
  body: string;
  category: NotificationCategory;
  entityType?: string;
  entityId?: number;
  channel?: "in_app" | "email" | "sms";
}

export async function notify(input: NotifyInput): Promise<void> {
  try {
    await db.insert(notifications).values({
      userId: input.userId,
      channel: input.channel ?? "in_app",
      title: input.title,
      body: input.body,
      category: input.category,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      sentAt: new Date(),
    });
  } catch (err) {
    console.error("[notification] write failed:", err);
  }
}

export async function notifyMultiple(inputs: NotifyInput[]): Promise<void> {
  if (inputs.length === 0) return;
  try {
    await db.insert(notifications).values(
      inputs.map((input) => ({
        userId: input.userId,
        channel: input.channel ?? ("in_app" as const),
        title: input.title,
        body: input.body,
        category: input.category,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        sentAt: new Date(),
      }))
    );
  } catch (err) {
    console.error("[notification] bulk write failed:", err);
  }
}

export async function getUserNotifications(
  userId: number,
  opts?: { unreadOnly?: boolean; limit?: number; offset?: number }
) {
  const conditions = [eq(notifications.userId, userId)];
  if (opts?.unreadOnly) conditions.push(isNull(notifications.readAt));

  return db
    .select()
    .from(notifications)
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt))
    .limit(opts?.limit ?? 50)
    .offset(opts?.offset ?? 0);
}

export async function getUnreadCount(userId: number): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(row?.count ?? 0);
}

export async function markRead(notificationId: number, userId: number): Promise<boolean> {
  const result = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning({ id: notifications.id });
  return result.length > 0;
}

export async function markAllRead(userId: number): Promise<number> {
  const result = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  return result.length;
}
