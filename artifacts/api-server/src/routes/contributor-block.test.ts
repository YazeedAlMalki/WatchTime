import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const CONTRIB = "test-contrib-block-contributor";
const MOD = "test-contrib-block-moderator";

vi.mock("../middlewares/auth", () => ({
  requireAdmin: (req: any, res: any, next: any) => {
    if (req.get("x-test-admin") !== "1") return res.status(403).json({ error: "Forbidden" });
    req.userId = req.get("x-test-user");
    req.isAdmin = true;
    next();
  },
  requireAuth: (req: any, res: any, next: any) => {
    const userId = req.get("x-test-user");
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    req.userId = userId;
    req.isAdmin = req.get("x-test-admin") === "1";
    next();
  },
  optionalAuth: (_req: any, _res: any, next: any) => next(),
}));
vi.mock("../lib/logger", () => ({
  logger: {
    info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn(), trace: vi.fn(), fatal: vi.fn(),
    child: () => ({ info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn(), trace: vi.fn(), fatal: vi.fn() }),
  },
}));
vi.mock("pino-http", () => ({ default: () => (req: any, _res: any, next: any) => {
  req.log = { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() };
  next();
} }));
vi.mock("@clerk/express", () => ({
  clerkMiddleware: () => (_req: any, _res: any, next: any) => next(),
  clerkClient: { users: { deleteUser: async () => ({}) } },
}));
vi.mock("../middlewares/clerkProxyMiddleware", () => ({
  CLERK_PROXY_PATH: "/__clerk",
  clerkProxyMiddleware: () => (_req: any, _res: any, next: any) => next(),
  getClerkProxyHost: () => null,
}));

import supertest from "supertest";
import { eq, inArray, sql } from "drizzle-orm";
import app from "../app";
import { db, usersTable, titlesTable, contributionsTable, reportsTable, adminAuditLogTable } from "@workspace/db";

const request = supertest;
let titleId: number;
let contributionId: number;

async function cleanup() {
  const ids = [CONTRIB, MOD];
  await db.delete(adminAuditLogTable).where(inArray(adminAuditLogTable.adminId, ids));
  await db.delete(usersTable).where(inArray(usersTable.id, ids));
  await db.execute(sql`DELETE FROM rate_limit_hits WHERE key LIKE ${"%:test-contrib-block-%"}`);
}

beforeAll(async () => {
  await cleanup();
  const [t] = await db.insert(titlesTable).values({ type: "movie", name: "Contributor block fixture", year: 2002 }).returning();
  titleId = t.id;
});

beforeEach(async () => {
  await cleanup();
  await db.insert(usersTable).values([
    { id: CONTRIB, email: "contrib-block@example.test", isAdmin: false },
    { id: MOD, email: "contrib-mod@example.test", isAdmin: false },
  ]);
  const [c] = await db.insert(contributionsTable)
    .values({ titleId, userId: CONTRIB, category: "Language", severity: "mild", description: "abusive text" })
    .returning();
  contributionId = c.id;
});

afterAll(async () => {
  await cleanup();
  await db.delete(titlesTable).where(eq(titlesTable.id, titleId));
});

const contribute = () =>
  request(app)
    .post(`/api/titles/${titleId}/safety/contributions`)
    .set("x-test-user", CONTRIB)
    .send({ category: "Language", severity: "mild", description: "again" });

const moderate = (body: object, user = MOD) =>
  request(app)
    .patch(`/api/admin/contributions/${contributionId}`)
    .set("x-test-user", user)
    .set("x-test-admin", "1")
    .send(body);

describe("blocking abusive contributors", () => {
  it("rejects and blocks a contributor, who then cannot submit; unblocking restores the normal rules", async () => {
    // Not blocked yet: the request reaches the eligibility rule instead.
    const before = await contribute();
    expect(before.status).toBe(403);
    expect(before.body.error).toMatch(/Track at least/);

    await moderate({ status: "rejected", blockContributor: true }).expect(200);
    const [blocked] = await db.select().from(usersTable).where(eq(usersTable.id, CONTRIB));
    expect(blocked.contributionsBlockedAt).toBeInstanceOf(Date);

    const after = await contribute();
    expect(after.status).toBe(403);
    expect(after.body.error).toBe("Contributions are disabled for this account.");

    const audit = await db.select().from(adminAuditLogTable).where(eq(adminAuditLogTable.adminId, MOD));
    expect(audit.map((a) => a.action).sort()).toEqual(["block_contributor", "rejected_contribution"]);

    await moderate({ status: "rejected", blockContributor: false }).expect(200);
    const [unblocked] = await db.select().from(usersTable).where(eq(usersTable.id, CONTRIB));
    expect(unblocked.contributionsBlockedAt).toBeNull();
    expect((await contribute()).body.error).toMatch(/Track at least/);
  });

  it("leaves the block unchanged when blockContributor is omitted and requires an admin", async () => {
    await moderate({ status: "rejected" }).expect(200);
    const [row] = await db.select().from(usersTable).where(eq(usersTable.id, CONTRIB));
    expect(row.contributionsBlockedAt).toBeNull();

    await request(app)
      .patch(`/api/admin/contributions/${contributionId}`)
      .set("x-test-user", CONTRIB)
      .send({ status: "rejected", blockContributor: true })
      .expect(403);
  });

  it("accepts an objectionable-content report", async () => {
    const res = await request(app)
      .post(`/api/titles/${titleId}/safety/reports`)
      .set("x-test-user", CONTRIB)
      .send({ reason: "objectionable_content", sourceName: "WatchTime Community", details: "abusive wording" })
      .expect(201);
    expect(res.body.reason).toBe("objectionable_content");
    await db.delete(reportsTable).where(eq(reportsTable.id, res.body.id));
  });
});
