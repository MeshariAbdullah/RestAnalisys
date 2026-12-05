import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";

interface NotifyParams {
  userId: number;
  type: string;
  title: string;
  body: string;
  entityType?: string;
  entityId?: number;
}

export async function notify(params: NotifyParams) {
  const [row] = await db
    .insert(notifications)
    .values({
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      entityType: params.entityType,
      entityId: params.entityId,
    })
    .returning();
  return row;
}

export async function notifyMany(items: NotifyParams[]) {
  if (items.length === 0) return [];
  return db
    .insert(notifications)
    .values(
      items.map((p) => ({
        userId: p.userId,
        type: p.type,
        title: p.title,
        body: p.body,
        entityType: p.entityType,
        entityId: p.entityId,
      }))
    )
    .returning();
}
