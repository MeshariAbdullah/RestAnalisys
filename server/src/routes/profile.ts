import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { authenticate, AuthedRequest, signToken } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { UnauthorizedError, ValidationError } from "../utils/errors.js";
import { recordAudit } from "../services/auditService.js";
import { ProfileUpdateSchema, PasswordChangeSchema } from "../utils/schemas.js";

const router = Router();

router.patch(
  "/",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const input = ProfileUpdateSchema.parse(req.body);
    const userId = req.user!.userId;

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.fullName) updates.fullName = input.fullName;
    if (input.phone) updates.phoneE164 = input.phone;
    if (input.nationalAddressJson) updates.nationalAddressJson = input.nationalAddressJson;

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phoneE164: users.phoneE164,
        role: users.role,
        nafathVerified: users.nafathVerified,
        kycStatus: users.kycStatus,
        trustScore: users.trustScore,
      });

    await recordAudit({
      req,
      action: "profile.update",
      entityType: "user",
      entityId: userId,
      after: updates,
    });

    res.json(updated);
  })
);

router.post(
  "/change-password",
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = PasswordChangeSchema.parse(req.body);
    const userId = req.user!.userId;

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw new UnauthorizedError();

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new ValidationError("Current password is incorrect");

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      nafathVerified: user.nafathVerified,
    });

    await recordAudit({
      req,
      action: "profile.change_password",
      entityType: "user",
      entityId: userId,
    });

    res.json({ ok: true, token });
  })
);

export default router;
