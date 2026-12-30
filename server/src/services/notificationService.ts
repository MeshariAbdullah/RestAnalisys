import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { notifications, users, assets } from "../db/schema.js";
import type { Notification } from "../db/schema.js";

interface CreateNotificationInput {
  userId: number;
  type: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: number;
}

export async function createNotification(
  input: CreateNotificationInput
): Promise<Notification> {
  const [row] = await db.insert(notifications).values(input).returning();
  return row;
}

export async function notifyAssetOwner(
  assetId: number,
  type: string,
  title: string,
  message: string
): Promise<void> {
  try {
    const [asset] = await db
      .select({ ownerId: assets.ownerId })
      .from(assets)
      .where(eq(assets.id, assetId))
      .limit(1);
    if (!asset) return;
    await createNotification({
      userId: asset.ownerId,
      type,
      title,
      message,
      entityType: "asset",
      entityId: assetId,
    });
  } catch (err) {
    console.error("[notification] notifyAssetOwner failed:", err);
  }
}

export async function notifyRenter(
  renterId: number,
  type: string,
  title: string,
  message: string,
  entityType?: string,
  entityId?: number
): Promise<void> {
  try {
    await createNotification({ userId: renterId, type, title, message, entityType, entityId });
  } catch (err) {
    console.error("[notification] notifyRenter failed:", err);
  }
}

export async function notifyRole(
  role: string,
  type: string,
  title: string,
  message: string,
  entityType?: string,
  entityId?: number
): Promise<void> {
  try {
    const roleUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, role as any));
    for (const u of roleUsers) {
      await createNotification({ userId: u.id, type, title, message, entityType, entityId });
    }
  } catch (err) {
    console.error("[notification] notifyRole failed:", err);
  }
}
