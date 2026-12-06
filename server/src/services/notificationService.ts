import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";

interface CreateNotification {
  userId: number;
  type: string;
  title: string;
  body?: string;
  link?: string;
}

export async function notify(input: CreateNotification) {
  const [row] = await db
    .insert(notifications)
    .values({
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link,
    })
    .returning();
  return row;
}

export async function notifyMultiple(inputs: CreateNotification[]) {
  if (inputs.length === 0) return;
  await db.insert(notifications).values(
    inputs.map((n) => ({
      userId: n.userId,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
    }))
  );
}
