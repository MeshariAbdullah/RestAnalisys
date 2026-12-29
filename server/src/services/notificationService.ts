import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";
import { eq, and, isNull, desc, sql } from "drizzle-orm";

export type NotificationType =
  | "asset.approved"
  | "asset.rejected"
  | "asset.inspection_complete"
  | "asset.listed"
  | "rental.created"
  | "rental.confirmed"
  | "rental.delivered"
  | "rental.returned"
  | "rental.closed"
  | "rental.cancelled"
  | "payout.ready"
  | "payout.paid"
  | "dispute.opened"
  | "dispute.resolved"
  | "legal.signed"
  | "sanad.issued"
  | "risk.warning";

interface CreateNotificationInput {
  userId: number;
  type: NotificationType;
  title: string;
  body: string;
  entityType?: string;
  entityId?: number;
  meta?: Record<string, unknown>;
}

export async function createNotification(input: CreateNotificationInput) {
  try {
    const [row] = await db
      .insert(notifications)
      .values({
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        entityType: input.entityType,
        entityId: input.entityId,
        metaJson: (input.meta as object) ?? null,
      })
      .returning();
    return row;
  } catch (err) {
    console.error("[notification] write failed:", err);
    return null;
  }
}

export async function createNotifications(inputs: CreateNotificationInput[]) {
  if (inputs.length === 0) return [];
  try {
    return await db
      .insert(notifications)
      .values(
        inputs.map((n) => ({
          userId: n.userId,
          type: n.type,
          title: n.title,
          body: n.body,
          entityType: n.entityType,
          entityId: n.entityId,
          metaJson: (n.meta as object) ?? null,
        }))
      )
      .returning();
  } catch (err) {
    console.error("[notification] batch write failed:", err);
    return [];
  }
}

export async function getUserNotifications(userId: number, limit = 50, offset = 0) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getUnreadCount(userId: number): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(row?.count ?? 0);
}

export async function markAsRead(notificationId: number, userId: number) {
  const [updated] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning();
  return updated;
}

export async function markAllRead(userId: number) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}
