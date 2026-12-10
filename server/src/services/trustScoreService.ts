import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { rentals, users } from "../db/schema.js";
import { trustScoreToCategory } from "./riskEngine.js";

export async function recalculateTrustScore(userId: number): Promise<{ score: number; category: string }> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return { score: 50, category: "medium" };

  const stats = await db
    .select({
      completed: sql<number>`count(*) filter (where status in ('closed'))`,
      penalty: sql<number>`count(*) filter (where status in ('closed_with_penalty'))`,
      disputed: sql<number>`count(*) filter (where status in ('in_dispute','enforcement'))`,
      cancelled: sql<number>`count(*) filter (where status = 'cancelled')`,
      lateReturns: sql<number>`count(*) filter (where returned_at::date > end_date::date and status in ('closed','closed_with_penalty','under_inspection'))`,
    })
    .from(rentals)
    .where(eq(rentals.renterId, userId));

  const row = stats[0] ?? { completed: 0, penalty: 0, disputed: 0, cancelled: 0, lateReturns: 0 };
  const completed = Number(row.completed ?? 0);
  const penalty = Number(row.penalty ?? 0);
  const disputed = Number(row.disputed ?? 0);
  const cancelled = Number(row.cancelled ?? 0);
  const lateReturns = Number(row.lateReturns ?? 0);

  let score = 50;

  const accountAgeDays = Math.floor(
    (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (accountAgeDays >= 365) score += 10;
  else if (accountAgeDays >= 90) score += 5;
  else if (accountAgeDays < 30) score -= 5;

  score += Math.min(completed * 3, 20);
  score -= penalty * 2;
  score -= disputed * 10;
  score -= lateReturns * 5;
  if (cancelled >= 3) score -= 5;
  if (user.nafathVerified) score += 5;
  if (user.kycStatus === "verified") score += 3;
  if (user.phoneVerified) score += 2;

  score = Math.max(0, Math.min(100, score));
  const category = trustScoreToCategory(score);

  await db
    .update(users)
    .set({ trustScore: score, riskCategory: category, updatedAt: new Date() })
    .where(eq(users.id, userId));

  return { score, category };
}
