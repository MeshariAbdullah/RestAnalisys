import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";

interface NotifyInput {
  userId: number;
  title: string;
  body: string;
  category: string;
  entityType?: string;
  entityId?: number;
}

export async function notify(input: NotifyInput): Promise<void> {
  try {
    await db.insert(notifications).values({
      userId: input.userId,
      channel: "in_app",
      title: input.title,
      body: input.body,
      category: input.category,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
    });
  } catch (err) {
    console.error("[notification] write failed:", err);
  }
}

export async function notifyMultiple(inputs: NotifyInput[]): Promise<void> {
  if (inputs.length === 0) return;
  try {
    await db.insert(notifications).values(
      inputs.map((n) => ({
        userId: n.userId,
        channel: "in_app" as const,
        title: n.title,
        body: n.body,
        category: n.category,
        entityType: n.entityType ?? null,
        entityId: n.entityId ?? null,
      }))
    );
  } catch (err) {
    console.error("[notification] batch write failed:", err);
  }
}
