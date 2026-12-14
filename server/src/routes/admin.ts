/**
 * Admin dashboard routes — financial overview, risk monitoring, user management.
 */

import { Router } from "express";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  users,
  assets,
  rentals,
  payments,
  disputes,
  sanadRecords,
  riskScores,
  auditLogs,
  integrationEvents,
} from "../db/schema.js";
import { authenticate, AuthedRequest } from "../middleware/auth.js";
import { requirePermission } from "../middleware/rbac.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { NotFoundError } from "../utils/errors.js";
import { recordAudit } from "../services/auditService.js";

const router = Router();

// ── Top-level KPIs for the admin dashboard ─────────────────────────────────
router.get(
  "/kpis",
  authenticate,
  requirePermission("finance.read"),
  asyncHandler(async (_req, res) => {
    const [usersCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [listedCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(assets)
      .where(eq(assets.status, "listed"));
    const [rentedCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(assets)
      .where(eq(assets.status, "rented_out"));
    const [rentalsMtd] = await db
      .select({ count: sql<number>`count(*)` })
      .from(rentals)
      .where(sql`created_at >= date_trunc('month', now())`);

    const revenue = await db
      .select({
        rentalSubtotal: sql<string>`coalesce(sum(rental_subtotal_halalas),0)`,
        platformFee: sql<string>`coalesce(sum(platform_fee_halalas),0)`,
        vat: sql<string>`coalesce(sum(vat_halalas),0)`,
      })
      .from(rentals)
      .where(inArray(rentals.status, ["closed", "closed_with_penalty", "active"]));

    const [openDisputes] = await db
      .select({ count: sql<number>`count(*)` })
      .from(disputes)
      .where(inArray(disputes.status, ["open", "investigating", "awaiting_evidence"]));

    const [activeSanads] = await db
      .select({ count: sql<number>`count(*)` })
      .from(sanadRecords)
      .where(eq(sanadRecords.status, "active"));

    const [underExecution] = await db
      .select({ count: sql<number>`count(*)` })
      .from(sanadRecords)
      .where(eq(sanadRecords.status, "under_execution"));

    res.json({
      users: Number(usersCount?.count ?? 0),
      listedAssets: Number(listedCount?.count ?? 0),
      rentedAssets: Number(rentedCount?.count ?? 0),
      rentalsThisMonth: Number(rentalsMtd?.count ?? 0),
      revenue: {
        rentalSubtotalHalalas: Number(revenue[0]?.rentalSubtotal ?? 0),
        platformFeeHalalas: Number(revenue[0]?.platformFee ?? 0),
        vatHalalas: Number(revenue[0]?.vat ?? 0),
      },
      openDisputes: Number(openDisputes?.count ?? 0),
      activeSanads: Number(activeSanads?.count ?? 0),
      sanadsUnderExecution: Number(underExecution?.count ?? 0),
    });
  })
);

// ── Revenue trend chart ────────────────────────────────────────────────────
router.get(
  "/revenue-trend",
  authenticate,
  requirePermission("finance.read"),
  asyncHandler(async (_req, res) => {
    const rows = await db.execute(sql`
      select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day,
             sum(total_payable_halalas) as total_halalas,
             sum(platform_fee_halalas) as fee_halalas,
             count(*) as rentals
      from rentals
      where created_at >= now() - interval '30 days'
      group by 1
      order by 1 asc
    `);
    res.json(rows.rows);
  })
);

// ── Risk monitoring: users with low trust scores ───────────────────────────
router.get(
  "/risk/low-trust",
  authenticate,
  requirePermission("user.read"),
  asyncHandler(async (_req, res) => {
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        trustScore: users.trustScore,
        riskCategory: users.riskCategory,
        isBlocked: users.isBlocked,
      })
      .from(users)
      .where(sql`trust_score < 60`)
      .orderBy(users.trustScore)
      .limit(50);
    res.json(rows);
  })
);

// ── User list ──────────────────────────────────────────────────────────────
router.get(
  "/users",
  authenticate,
  requirePermission("user.read"),
  asyncHandler(async (req, res) => {
    const role = (req.query.role as string | undefined) ?? undefined;
    const query = db.select().from(users);
    const rows = role
      ? await query.where(eq(users.role, role as any)).limit(200)
      : await query.limit(200);
    res.json(rows);
  })
);

// ── Block / unblock a user ─────────────────────────────────────────────────
router.post(
  "/users/:id/block",
  authenticate,
  requirePermission("user.block"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const { reason, block } = req.body as { reason?: string; block: boolean };
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!user) throw new NotFoundError("User");
    const [updated] = await db
      .update(users)
      .set({
        isBlocked: block,
        blockedReason: block ? reason ?? "blocked by admin" : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    await recordAudit({
      req,
      action: block ? "user.block" : "user.unblock",
      entityType: "user",
      entityId: id,
      before: user,
      after: updated,
    });
    res.json(updated);
  })
);

// ── Create a staff user (admin/inspector/operations) ───────────────────────
router.post(
  "/users",
  authenticate,
  requirePermission("user.create_staff"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const { email, fullName, role, passwordHash } = req.body as {
      email: string;
      fullName: string;
      role: "admin" | "operations" | "inspector";
      passwordHash: string;
    };
    const [user] = await db
      .insert(users)
      .values({
        email,
        fullName,
        role,
        passwordHash,
        nafathVerified: true,
        kycStatus: "verified",
      })
      .returning();
    await recordAudit({
      req,
      action: "user.create_staff",
      entityType: "user",
      entityId: user.id,
      after: { email, role },
    });
    res.status(201).json(user);
  })
);

// ── Recent risk decisions (for audit) ──────────────────────────────────────
router.get(
  "/risk/recent",
  authenticate,
  requirePermission("system.audit"),
  asyncHandler(async (_req, res) => {
    const rows = await db
      .select()
      .from(riskScores)
      .orderBy(desc(riskScores.createdAt))
      .limit(100);
    res.json(rows);
  })
);

// ── Integration events viewer ─────────────────────────────────────────────
router.get(
  "/integration-events",
  authenticate,
  requirePermission("system.audit"),
  asyncHandler(async (req, res) => {
    const provider = req.query.provider as string | undefined;
    const processed = req.query.processed as string | undefined;
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const offset = Number(req.query.offset) || 0;

    const conditions = [];
    if (provider) conditions.push(eq(integrationEvents.provider, provider));
    if (processed === "true") conditions.push(eq(integrationEvents.processed, true));
    if (processed === "false") conditions.push(eq(integrationEvents.processed, false));

    const rows = await db
      .select()
      .from(integrationEvents)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(integrationEvents.createdAt))
      .limit(limit)
      .offset(offset);
    res.json({ items: rows });
  })
);

router.post(
  "/integration-events/:id/reprocess",
  authenticate,
  requirePermission("system.audit"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const [updated] = await db
      .update(integrationEvents)
      .set({ processed: false, error: null, processedAt: null })
      .where(eq(integrationEvents.id, id))
      .returning();
    if (!updated) throw new NotFoundError("Integration event");
    await recordAudit({
      req,
      action: "admin.integration_event_reprocess",
      entityType: "integration_event",
      entityId: id,
    });
    res.json(updated);
  })
);

// ── Audit log viewer ──────────────────────────────────────────────────────
router.get(
  "/audit-logs",
  authenticate,
  requirePermission("system.audit"),
  asyncHandler(async (req, res) => {
    const entityType = req.query.entityType as string | undefined;
    const entityId = req.query.entityId ? Number(req.query.entityId) : undefined;
    const actorUserId = req.query.actorUserId ? Number(req.query.actorUserId) : undefined;
    const action = req.query.action as string | undefined;
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const offset = Number(req.query.offset) || 0;

    const conditions = [];
    if (entityType) conditions.push(eq(auditLogs.entityType, entityType));
    if (entityId) conditions.push(eq(auditLogs.entityId, entityId));
    if (actorUserId) conditions.push(eq(auditLogs.actorUserId, actorUserId));
    if (action) conditions.push(eq(auditLogs.action, action));

    const rows = await db
      .select({
        id: auditLogs.id,
        actorUserId: auditLogs.actorUserId,
        actorRole: auditLogs.actorRole,
        actorEmail: users.email,
        actorName: users.fullName,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        beforeJson: auditLogs.beforeJson,
        afterJson: auditLogs.afterJson,
        ip: auditLogs.ip,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);
    res.json({ items: rows });
  })
);

router.get(
  "/audit-logs/stats",
  authenticate,
  requirePermission("system.audit"),
  asyncHandler(async (_req, res) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const rows = await db
      .select({
        action: auditLogs.action,
        count: sql<number>`count(*)`,
      })
      .from(auditLogs)
      .where(gte(auditLogs.createdAt, thirtyDaysAgo))
      .groupBy(auditLogs.action)
      .orderBy(sql`count(*) desc`);
    res.json(rows.map((r) => ({ action: r.action, count: Number(r.count) })));
  })
);

// ── System status overview ────────────────────────────────────────────────
router.get(
  "/system-status",
  authenticate,
  requirePermission("system.audit"),
  asyncHandler(async (_req, res) => {
    const usersByRole = await db.execute(sql`
      select role, count(*)::int as count from users group by role order by count desc
    `);

    const assetsByStatus = await db.execute(sql`
      select status, count(*)::int as count from assets group by status order by count desc
    `);

    const rentalsByStatus = await db.execute(sql`
      select status, count(*)::int as count from rentals group by status order by count desc
    `);

    const [recentErrors] = await db
      .select({ count: sql<number>`count(*)` })
      .from(integrationEvents)
      .where(and(
        eq(integrationEvents.processed, false),
        sql`error is not null`
      ));

    const [unprocessedEvents] = await db
      .select({ count: sql<number>`count(*)` })
      .from(integrationEvents)
      .where(eq(integrationEvents.processed, false));

    const [recentAudits] = await db
      .select({ count: sql<number>`count(*)` })
      .from(auditLogs)
      .where(gte(auditLogs.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)));

    res.json({
      integrations: {
        nafath: { configured: !!process.env.NAFATH_API_KEY, mode: process.env.NAFATH_API_KEY ? "live" : "dev_stub" },
        nafith: { configured: !!process.env.NAFITH_API_KEY, mode: process.env.NAFITH_API_KEY ? "live" : "dev_stub" },
        paymentGateway: { configured: !!process.env.PAYMENT_GATEWAY_API_KEY, mode: process.env.PAYMENT_GATEWAY_API_KEY ? "live" : "dev_stub" },
        zatca: { configured: !!process.env.ZATCA_API_KEY, mode: process.env.ZATCA_API_KEY ? "live" : "dev_stub" },
      },
      counts: {
        usersByRole: usersByRole.rows ?? [],
        assetsByStatus: assetsByStatus.rows ?? [],
        rentalsByStatus: rentalsByStatus.rows ?? [],
      },
      health: {
        integrationErrorCount: Number(recentErrors?.count ?? 0),
        unprocessedEventCount: Number(unprocessedEvents?.count ?? 0),
        auditLogsLast24h: Number(recentAudits?.count ?? 0),
      },
      timestamp: new Date().toISOString(),
    });
  })
);

export default router;
