import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  db, contributionsTable, reportsTable, feedbackTable, titlesTable, usersTable, adminAuditLogTable,
} from "@workspace/db";
import {
  ListAdminContributionsQueryParams, ListAdminReportsQueryParams, ListAdminFeedbackQueryParams,
  UpdateAdminContributionBody, UpdateAdminReportBody, UpdateAdminFeedbackBody,
} from "@workspace/api-zod";

// Mounted behind the parent admin router's authorization middleware.
const router: IRouter = Router();
const DEFAULT_MODERATION_PAGE_SIZE = 50;
const MAX_MODERATION_PAGE_SIZE = 100;
const MAX_MODERATION_PAGE_OFFSET = 1_000_000;

router.get("/contributions", async (req, res) => {
  if (req.query.category !== undefined && typeof req.query.category !== "string") {
    return res.status(400).json({ error: "Invalid contribution filters" });
  }
  const parsed = ListAdminContributionsQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Invalid contribution filters" });
  const { status, category, severity } = parsed.data;
  const limit = parsed.data.limit ?? DEFAULT_MODERATION_PAGE_SIZE;
  const offset = parsed.data.offset ?? 0;
  if (limit > MAX_MODERATION_PAGE_SIZE || offset > MAX_MODERATION_PAGE_OFFSET) {
    return res.status(400).json({ error: "Invalid contribution pagination" });
  }
  const rows = await db.select({ contribution: contributionsTable, titleName: titlesTable.name })
    .from(contributionsTable).innerJoin(titlesTable, eq(titlesTable.id, contributionsTable.titleId))
    .where(and(
      status ? eq(contributionsTable.status, status) : undefined,
      category ? eq(contributionsTable.category, category) : undefined,
      severity ? eq(contributionsTable.severity, severity) : undefined,
    ))
    .orderBy(desc(contributionsTable.createdAt), desc(contributionsTable.id))
    .limit(limit)
    .offset(offset);
  return res.json(rows.map(({ contribution, titleName }) => ({
    ...contribution, titleName, createdAt: contribution.createdAt.toISOString(),
  })));
});

router.patch("/contributions/:contributionId", async (req, res) => {
  const id = Number(req.params.contributionId);
  const parsed = UpdateAdminContributionBody.safeParse(req.body);
  if (!Number.isSafeInteger(id) || id < 1 || !parsed.success) {
    return res.status(400).json({ error: "Invalid contribution update" });
  }
  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(contributionsTable)
      .where(eq(contributionsTable.id, id)).for("update");
    if (!existing) return null;
    const [row] = await tx.update(contributionsTable).set({ status: parsed.data.status })
      .where(eq(contributionsTable.id, id)).returning();
    if (!row) return null;
    await tx.insert(adminAuditLogTable).values({
      adminId: req.userId!, action: `${parsed.data.status}_contribution`,
      entityType: "contribution", entityId: id,
      details: {
        titleId: row.titleId, category: row.category, severity: row.severity,
        statusBefore: existing.status, statusAfter: row.status,
      },
    });
    if (parsed.data.blockContributor !== undefined) {
      // The admin account is never blocked; blocking only affects new submissions.
      const [target] = await tx.update(usersTable)
        .set({ contributionsBlockedAt: parsed.data.blockContributor ? new Date() : null })
        .where(and(eq(usersTable.id, row.userId), eq(usersTable.isAdmin, false)))
        .returning({ id: usersTable.id });
      if (target) {
        await tx.insert(adminAuditLogTable).values({
          adminId: req.userId!,
          action: parsed.data.blockContributor ? "block_contributor" : "unblock_contributor",
          entityType: "contribution", entityId: id,
          details: { titleId: row.titleId },
        });
      }
    }
    return row;
  });
  if (!updated) return res.status(404).json({ error: "Not found" });
  const [title] = await db.select({ name: titlesTable.name }).from(titlesTable)
    .where(eq(titlesTable.id, updated.titleId));
  return res.json({ ...updated, titleName: title?.name ?? "", createdAt: updated.createdAt.toISOString() });
});

router.get("/reports", async (req, res) => {
  const parsed = ListAdminReportsQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Invalid report filters" });
  const limit = parsed.data.limit ?? DEFAULT_MODERATION_PAGE_SIZE;
  const offset = parsed.data.offset ?? 0;
  if (limit > MAX_MODERATION_PAGE_SIZE || offset > MAX_MODERATION_PAGE_OFFSET) {
    return res.status(400).json({ error: "Invalid report pagination" });
  }
  const rows = await db.select({ report: reportsTable, titleName: titlesTable.name })
    .from(reportsTable).innerJoin(titlesTable, eq(titlesTable.id, reportsTable.titleId))
    .where(parsed.data.status ? eq(reportsTable.status, parsed.data.status) : undefined)
    .orderBy(desc(reportsTable.createdAt), desc(reportsTable.id))
    .limit(limit)
    .offset(offset);
  return res.json(rows.map(({ report, titleName }) => ({
    ...report, titleName, createdAt: report.createdAt.toISOString(),
  })));
});

router.patch("/reports/:reportId", async (req, res) => {
  const id = Number(req.params.reportId);
  const parsed = UpdateAdminReportBody.safeParse(req.body);
  if (!Number.isSafeInteger(id) || id < 1 || !parsed.success) {
    return res.status(400).json({ error: "Invalid report update" });
  }
  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(reportsTable)
      .where(eq(reportsTable.id, id)).for("update");
    if (!existing) return null;
    const [row] = await tx.update(reportsTable).set({ status: parsed.data.status })
      .where(eq(reportsTable.id, id)).returning();
    if (!row) return null;
    await tx.insert(adminAuditLogTable).values({
      adminId: req.userId!, action: `${parsed.data.status}_report`,
      entityType: "report", entityId: id,
      details: {
        titleId: row.titleId, reason: row.reason,
        statusBefore: existing.status, statusAfter: row.status,
      },
    });
    return row;
  });
  if (!updated) return res.status(404).json({ error: "Not found" });
  const [title] = await db.select({ name: titlesTable.name }).from(titlesTable)
    .where(eq(titlesTable.id, updated.titleId));
  return res.json({ ...updated, titleName: title?.name ?? "", createdAt: updated.createdAt.toISOString() });
});

router.get("/feedback", async (req, res) => {
  const parsed = ListAdminFeedbackQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Invalid feedback filters" });
  const { status, category } = parsed.data;
  const limit = parsed.data.limit ?? DEFAULT_MODERATION_PAGE_SIZE;
  const offset = parsed.data.offset ?? 0;
  if (limit > MAX_MODERATION_PAGE_SIZE || offset > MAX_MODERATION_PAGE_OFFSET) {
    return res.status(400).json({ error: "Invalid feedback pagination" });
  }
  const rows = await db.select({ feedback: feedbackTable, userEmail: usersTable.email })
    .from(feedbackTable).leftJoin(usersTable, eq(usersTable.id, feedbackTable.userId))
    .where(and(
      status ? eq(feedbackTable.status, status) : undefined,
      category ? eq(feedbackTable.category, category) : undefined,
    )).orderBy(desc(feedbackTable.createdAt), desc(feedbackTable.id))
    .limit(limit)
    .offset(offset);
  return res.json(rows.map(({ feedback, userEmail }) => ({
    ...feedback, userEmail, createdAt: feedback.createdAt.toISOString(),
  })));
});

router.patch("/feedback/:feedbackId", async (req, res) => {
  const id = Number(req.params.feedbackId);
  const parsed = UpdateAdminFeedbackBody.safeParse(req.body);
  if (!Number.isSafeInteger(id) || id < 1 || !parsed.success) {
    return res.status(400).json({ error: "Invalid feedback update" });
  }
  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(feedbackTable)
      .where(eq(feedbackTable.id, id)).for("update");
    if (!existing) return null;
    const [row] = await tx.update(feedbackTable).set({ status: parsed.data.status })
      .where(eq(feedbackTable.id, id)).returning();
    if (!row) return null;
    await tx.insert(adminAuditLogTable).values({
      adminId: req.userId!, action: `feedback_${parsed.data.status}`,
      entityType: "feedback", entityId: id,
      details: {
        category: row.category,
        statusBefore: existing.status, statusAfter: row.status,
      },
    });
    return row;
  });
  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json({ ...updated, userEmail: null, createdAt: updated.createdAt.toISOString() });
});

export default router;
