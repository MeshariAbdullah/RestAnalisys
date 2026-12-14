import { Router } from "express";
import { desc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { ownerAgreements, users } from "../db/schema.js";
import { authenticate, AuthedRequest } from "../middleware/auth.js";
import { requirePermission } from "../middleware/rbac.js";
import { OwnerAgreementSignSchema } from "../utils/schemas.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { NotFoundError, ForbiddenError, LegalStateError } from "../utils/errors.js";
import { recordAudit } from "../services/auditService.js";
import { notify } from "../services/notificationService.js";

const router = Router();

router.post(
  "/",
  authenticate,
  requirePermission("asset.submit"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const ownerId = req.user!.userId;

    const existing = await db
      .select()
      .from(ownerAgreements)
      .where(eq(ownerAgreements.ownerId, ownerId))
      .limit(1);
    if (existing.length > 0 && existing[0].signedAt) {
      throw new LegalStateError("You already have an active agreement");
    }

    const [agreement] = await db
      .insert(ownerAgreements)
      .values({
        ownerId,
        version: "1.0",
        commissionPct: 20,
        effectiveFrom: new Date(),
      })
      .returning();

    await recordAudit({
      req,
      action: "owner_agreement.create",
      entityType: "owner_agreement",
      entityId: agreement.id,
      after: agreement,
    });

    res.status(201).json(agreement);
  })
);

router.get(
  "/mine",
  authenticate,
  requirePermission("asset.submit"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const rows = await db
      .select()
      .from(ownerAgreements)
      .where(eq(ownerAgreements.ownerId, req.user!.userId))
      .orderBy(desc(ownerAgreements.createdAt));
    res.json(rows);
  })
);

router.post(
  "/sign",
  authenticate,
  requirePermission("asset.submit"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const { agreementId } = OwnerAgreementSignSchema.parse(req.body);
    const ownerId = req.user!.userId;

    const [agreement] = await db
      .select()
      .from(ownerAgreements)
      .where(eq(ownerAgreements.id, agreementId))
      .limit(1);
    if (!agreement) throw new NotFoundError("Owner agreement");
    if (agreement.ownerId !== ownerId) throw new ForbiddenError();
    if (agreement.signedAt) throw new LegalStateError("Agreement already signed");

    const [signed] = await db
      .update(ownerAgreements)
      .set({
        signedAt: new Date(),
        signedIp: (req.headers["x-forwarded-for"] as string) ?? req.ip,
        guaranteeAccepted: true,
        effectiveUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      })
      .where(eq(ownerAgreements.id, agreementId))
      .returning();

    await recordAudit({
      req,
      action: "owner_agreement.sign",
      entityType: "owner_agreement",
      entityId: agreementId,
      after: signed,
    });

    notify({
      userId: ownerId,
      title: "Agreement Signed",
      body: "Your owner consignment agreement has been signed. You can now submit assets.",
      category: "legal",
      entityType: "owner_agreement",
      entityId: agreementId,
    });

    res.json(signed);
  })
);

router.get(
  "/",
  authenticate,
  requirePermission("user.read"),
  asyncHandler(async (_req, res) => {
    const rows = await db
      .select({
        id: ownerAgreements.id,
        ownerId: ownerAgreements.ownerId,
        ownerName: users.fullName,
        ownerEmail: users.email,
        version: ownerAgreements.version,
        commissionPct: ownerAgreements.commissionPct,
        guaranteeAccepted: ownerAgreements.guaranteeAccepted,
        signedAt: ownerAgreements.signedAt,
        effectiveFrom: ownerAgreements.effectiveFrom,
        effectiveUntil: ownerAgreements.effectiveUntil,
        createdAt: ownerAgreements.createdAt,
      })
      .from(ownerAgreements)
      .leftJoin(users, eq(ownerAgreements.ownerId, users.id))
      .orderBy(desc(ownerAgreements.createdAt))
      .limit(200);
    res.json(rows);
  })
);

export default router;
