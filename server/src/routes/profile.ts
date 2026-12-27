import { Router } from "express";
import bcrypt from "bcryptjs";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users, notifications } from "../db/schema.js";
import { authenticate, AuthedRequest } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { NotFoundError, UnauthorizedError, ValidationError } from "../utils/errors.js";
import { recordAudit } from "../services/auditService.js";

const router = Router();

router.patch(
  "/",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.userId;
    const { fullName, phoneE164, nationalAddressJson } = req.body as {
      fullName?: string;
      phoneE164?: string;
      nationalAddressJson?: Record<string, unknown>;
    };

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (fullName && fullName.length >= 2) updates.fullName = fullName;
    if (phoneE164) updates.phoneE164 = phoneE164;
    if (nationalAddressJson) updates.nationalAddressJson = nationalAddressJson;

    if (Object.keys(updates).length <= 1) {
      throw new ValidationError("No valid fields to update");
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();

    await recordAudit({
      req,
      action: "profile.update",
      entityType: "user",
      entityId: userId,
      after: updates,
    });

    res.json({
      id: updated.id,
      email: updated.email,
      fullName: updated.fullName,
      phoneE164: updated.phoneE164,
      nationalAddressJson: updated.nationalAddressJson,
    });
  })
);

router.post(
  "/change-password",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.userId;
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    if (!currentPassword || !newPassword) {
      throw new ValidationError("currentPassword and newPassword are required");
    }
    if (newPassword.length < 8) {
      throw new ValidationError("New password must be at least 8 characters");
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw new NotFoundError("User");

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new UnauthorizedError("Current password is incorrect");

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));

    await recordAudit({
      req,
      action: "profile.change_password",
      entityType: "user",
      entityId: userId,
    });

    res.json({ ok: true });
  })
);

router.get(
  "/notifications",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.userId;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const unreadOnly = req.query.unread === "true";

    const conditions = [eq(notifications.userId, userId)];
    if (unreadOnly) conditions.push(eq(notifications.read, false));

    const rows = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(limit);

    res.json(rows);
  })
);

router.get(
  "/notifications/unread-count",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.userId;
    const rows = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
    res.json({ count: rows.length });
  })
);

router.post(
  "/notifications/:id/read",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const [updated] = await db
      .update(notifications)
      .set({ read: true, readAt: new Date() })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.user!.userId)))
      .returning();
    if (!updated) throw new NotFoundError("Notification");
    res.json(updated);
  })
);

router.post(
  "/notifications/read-all",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    await db
      .update(notifications)
      .set({ read: true, readAt: new Date() })
      .where(and(eq(notifications.userId, req.user!.userId), eq(notifications.read, false)));
    res.json({ ok: true });
  })
);

export default router;
